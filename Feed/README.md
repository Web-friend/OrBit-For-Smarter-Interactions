<div align="center">

# Orbit

**A social feed that feels alive.**

Posts, profiles, friendships, communities and real-time one-to-one chat — built as a single SvelteKit application.

[![CI](https://github.com/Web-friend/WeblyIO.2/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Web-friend/WeblyIO.2/actions/workflows/ci.yml)
![Svelte 5](https://img.shields.io/badge/Svelte-5-FF3E00?logo=svelte&logoColor=white)
![SvelteKit 2](https://img.shields.io/badge/SvelteKit-2-FF3E00)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Prisma 8](https://img.shields.io/badge/Prisma-8-2D3748?logo=prisma&logoColor=white)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Bun 1.4](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)

[Quick start](#quick-start) · [Architecture](#architecture) · [How it works](#how-it-works) · [Security](#security-model) · [Deployment](#deployment) · [Troubleshooting](#troubleshooting)

</div>

---

Orbit is a full-stack social product: a guest-friendly feed, three-step onboarding, profiles with a real social graph, communities, a public post composer, and chat that asks before a stranger can talk to you.

It is built for the parts social apps usually get wrong. A conversation with someone you are not friends with starts as a **request**, and the messages stay hidden until it is accepted. Login limits **fail closed** instead of quietly switching themselves off when the cache is down. Sessions cannot be rewritten by a URL. Posts are queued and retried across two data stores. Every rule that matters is enforced on the server and covered by a check.

> **Status:** test-ready, not production-hardened. The current assessment, including the conditional go/no-go verdict and the operator checklist, is in [`Test-Readiness-Report.pdf`](Test-Readiness-Report.pdf). The deeper design notes live in [`Feed-Chat-Realtime-Report.pdf`](Feed-Chat-Realtime-Report.pdf), [`Feed-UserProfile-Change-Report.pdf`](Feed-UserProfile-Change-Report.pdf) and [`Valkey-Blocking-Fix-Report.pdf`](Valkey-Blocking-Fix-Report.pdf).

## Contents

- [What you get](#what-you-get)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Project layout](#project-layout)
- [How it works](#how-it-works)
- [Security model](#security-model)
- [Testing and quality gates](#testing-and-quality-gates)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## What you get

| Area | What is implemented |
| --- | --- |
| **Guest feed** | Recommended posts, recommended communities, latest posts and offset-based “load more” pagination — all readable without an account. |
| **Onboarding** | The canonical three-step flow at `/sign-up`: account details, skills and a 100-word bio, then a plan and a Cloudflare Turnstile challenge. The account is created, signed in and redirected to its profile. |
| **Profiles** | Five tabs — profile, friends, communities, requests, settings — with real counts, follow/unfollow, friend requests and a public bio. |
| **Communities** | Browse, create, join and leave communities, and publish community posts. |
| **Composer** | Title and body only, because that is what the store supports. Published posts are public and are queued through Valkey before landing in Supabase. |
| **Chat** | One-to-one conversations with a consent state machine, message history paging, a WebSocket transport and a polling fallback. |
| **Search** | Case-insensitive people search by display name or username, with `%` and `_` escaped and `Cmd/Ctrl+K` focus. |
| **Account settings** | Update display name, username and bio; change the password after re-checking the current one; verify an email address with a six-digit code. Unsupported features are labelled as unavailable instead of pretending. |
| **Operations** | Liveness and readiness probes, a WebSocket health endpoint, Docker image, CI workflow, deterministic seeds, and three database-backed verification scripts. |

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>Svelte 5 · Tailwind 4"]

    subgraph APP["SvelteKit on Bun · adapter-node"]
        H["hooks.server.ts<br/>session · clients · headers"]
        R["Routes and server actions"]
        W["Write-behind worker"]
        RT["Realtime server<br/>/ws"]
    end

    P[("PostgreSQL 17<br/>accounts · social graph · chat")]
    V[("Valkey / Upstash<br/>cache · limits · queue · pub/sub")]
    S[("Supabase<br/>UserPosts32")]
    M["Resend / SMTP"]
    T["Cloudflare Turnstile"]

    B -->|HTTP| H
    B <-->|WebSocket| RT
    H --> R
    R --> P
    R --> V
    R --> S
    W --> V
    W --> S
    R --> M
    B -.->|challenge| T
    R -.->|verify| T
```

Three stores, three jobs, no ambiguity about which one is the truth:

| Store | Owns | Notes |
| --- | --- | --- |
| **PostgreSQL** | Users, profiles, follows, friend requests, communities, memberships, chats, messages, verification tokens, notification inbox and outbox | The relational source of truth. Inbox rows and their outbox events are committed together through Prisma 8's typed ORM. |
| **Supabase** | Published posts in `public."UserPosts32"` | A separate public content store with row-level security: the publishable key can read, the server secret key writes. |
| **Valkey** | Profile and chat caches, rate-limit counters, reset tokens, the publish queue, chat and notification pub/sub | Cache data is rebuildable. PostgreSQL remains the source of truth; the notifications the outbox drainer publishes are delivered from what it has already committed. |

The request pipeline is deliberately small. `src/hooks.server.ts` builds the Supabase client and the Valkey handle, loads the iron-session cookie into `locals`, **locks the session identity** so no route can rewrite it, resolves the request, and applies the browser-hardening headers on the way out.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | SvelteKit 2 with Svelte 5 runes, TypeScript 5.9, Vite 8 |
| Styling | Tailwind CSS 4 and Skeleton 5, dark glass UI with cyan/violet accents |
| Runtime | Bun 1.4.1 locally and in Docker; Node 20+ supported by the adapter |
| Data | Prisma 8 (ORM + Composer, currently a release candidate), PostgreSQL 17 |
| Cache and messaging | Valkey 8 locally, Upstash in the hosted environment, via `iovalkey` |
| Live notifications | In-app outbox drainer every second over PostgreSQL, Valkey pub/sub, a WebSocket under `/ws/notifications` |
| Public posts | Supabase (`@supabase/supabase-js`) with RLS |
| Sessions | `iron-session` — encrypted, HttpOnly, `SameSite=Lax`, 7 days |
| Passwords | PBKDF2-SHA256, 310,000 iterations, per-user salt |
| Bot protection | Cloudflare Turnstile on signup, login, reset and verification requests |
| Mail | Resend for password recovery; SMTP (Gmail app password by default) for verification codes |
| Delivery | `@sveltejs/adapter-node`, Docker, Prisma Compute |

## Quick start

### Prerequisites

| Requirement | Why |
| --- | --- |
| [Bun](https://bun.sh) 1.4.1 | Package manager, test runner and the production process. |
| Podman or Docker | Local PostgreSQL and Valkey for Option B and C. |
| A Supabase project | The feed reads posts from `UserPosts32`. You need the project URL and publishable key. |
| Optional accounts | Upstash (hosted Valkey), Resend (password reset), a Gmail app password (email verification), Cloudflare Turnstile. |

Clone the repository and install dependencies once:

```bash
git clone https://github.com/Web-friend/WeblyIO.2.git
cd WeblyIO.2/Feed
bun install
cp .env.example .env
```

Fill in at least `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_PUBLISHABLE_KEY` and a random `SESSION_PASSWORD` of 32+ characters. Then pick one of the three ways to run the app.

> `.env.example` ships placeholder Upstash values so the file is complete. In local development an explicit `VALKEY_URL` takes precedence and the placeholders are ignored; in a hosted deployment, replace them with a real Upstash REST URL and token, or comment them out if you are not using Upstash at all.

### Option A: Prisma Composer (one command)

```bash
bun run dev:composer
```

Composer provisions a local Prisma Postgres database, applies the contract, builds the app and starts it. This is the shortest path when you do not want to manage containers.

### Option B: Podman or Docker plus the Vite dev server

```bash
podman compose up -d
```

The compose file starts PostgreSQL on **5433** (not 5432) and Valkey on **6379**. Add these to `.env`:

```dotenv
DATABASE_URL=postgresql://feed:feed_dev_password@localhost:5433/feed
VALKEY_URL=redis://localhost:6379
```

### Optional: Laya AI community moderation

Laya runs as a local Rust service in Compose. Its model is optional: without it, communities with moderation enabled still hold new posts and comments for admin review, but no model suggestions are shown.

Install Git LFS and make sure Docker Compose or Podman Compose is available. From the repository root, run the bootstrap script:

```bash
git lfs install
if [ ! -d laya/.git ]; then git clone https://huggingface.co/convaiinnovations/laya laya; fi
git -C laya lfs pull
sh services/laya-moderator/bootstrap-laya.sh
```

The script creates `.venv` if needed, exports the model to `model-artifacts/laya.onnx`, starts the service, and runs an inference smoke test. These local environments, model files, and Rust build outputs are ignored by Git.

The script adds the local service URL to `.env` when it is missing. To configure a shared API key, set it in the Feed `.env` file:

```dotenv
LAYA_SERVICE_URL=http://127.0.0.1:8081
LAYA_API_KEY=replace-with-a-long-random-secret
```

To export the model without starting the service, pass `--no-start`. You can also start the service directly with Compose:

```bash
sh services/laya-moderator/bootstrap-laya.sh --no-start
docker compose --profile ai up --build -d laya-moderator
```

The same `.env` values configure the app and the service. In a community's admin dashboard, enable moderation and save its guidelines to have Laya score guideline violations, spam, and toxicity. Submissions remain hidden until an admin approves them; Laya only suggests flags and does not make moderation decisions. For full setup, troubleshooting, and API details, see [the Laya moderator guide](services/laya-moderator/README.md).

### Live notifications

Every write that creates a notification also appends an outbox event in the same PostgreSQL transaction. A drainer that runs inside the SvelteKit server picks those events up within a second: it locks a batch of outbox rows with `SELECT ... FOR UPDATE SKIP LOCKED` (so more than one instance can drain without fighting), publishes each event to the `notifications:<userId>` Valkey channel, and deletes the batch in the same transaction. The publish lands before the delete, so a crash between the two replays the event the next time around — delivery is at least once, and the browser dedupes by notification id. There is no second service, no replication slot and no extra container between the write and the push.

The notifications WebSocket lives at `/ws/notifications`. It needs nothing but the session cookie: the socket carries the notifications of the signed-in account, and pushes them the moment the drainer publishes them. When Valkey is down the drainer pauses — the events wait in the table rather than being lost — and the header falls back to what the page was served with.

Apply the schema and create the deterministic test accounts:

```bash
bun run db:update
bun run seed
bun run dev
```

Open <http://localhost:5173>. The guest feed is at `/`, sign-up at `/sign-up`, and sign-in at `/Auth`.

Stop the containers when you are done — both volumes persist, so the data survives:

```bash
podman compose down
```

### Option C: Docker

The build embeds the two public Supabase values, so they are build arguments:

```bash
docker build Feed -t orbit \
  --build-arg PUBLIC_SUPABASE_URL=https://your-project.supabase.co \
  --build-arg PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_replace_me

docker run --rm -p 3000:3000 \
  -e ORIGIN='http://localhost:3000' \
  -e SESSION_PASSWORD='replace-with-at-least-32-random-characters' \
  -e DATABASE_URL='postgresql://user:password@host:5432/feed' \
  -e VALKEY_URL='redis://host:6379' \
  -e SUPABASE_SERVICE_ROLE_KEY='sb_secret_replace_me' \
  orbit
```

`ORIGIN` must match the public origin, or SvelteKit's form-action and CSRF checks reject submissions. Use `https://your-domain` behind TLS.

The image runs `bun build/index.js` on port 3000. `DATABASE_URL`, `SESSION_PASSWORD` and `VALKEY_URL` have build-only placeholder defaults so a clean checkout can build; real values are supplied at run time.

### First-run checklist

1. `GET /healthz` returns `200 {"status":"ok"}`.
2. `GET /readyz` returns `200` once PostgreSQL and Valkey answer.
3. The guest feed shows posts (or an empty state if Supabase has none).
4. `bun run check:data` reports that every post resolves to a real user.
5. Sign in with a seeded account, or create one at `/sign-up`.

## Configuration

Environment variables fall into three groups. The deployment validates the pairs: a half-configured feature is refused at startup instead of failing at the first request.

### Core runtime settings

| Variable | Purpose |
| --- | --- |
| `SESSION_PASSWORD` | Encrypts the session cookie and derives reset-token keys. Minimum 32 characters. The server refuses to start without it. |
| A Valkey connection | See [Valkey resolution order](#valkey-resolution-order). Used for rate limits, caches, queues and pub/sub. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase key. When present it is used for reads and writes; without it the app falls back to the publishable key, so the feed still renders but publishing fails once RLS is active. Accepts the project secret key (`sb_secret_...`) or a legacy `service_role` JWT. A personal access token (`sbp_...`) is **not** an API key and is rejected with a warning. |

### Required at build time

These are inlined into the client bundle by SvelteKit, so they must be present when `bun run build` or `bun run deploy` runs. Changing them requires a rebuild.

| Variable | Purpose |
| --- | --- |
| `PUBLIC_SUPABASE_URL` | Supabase project URL. |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_...`). Visible to browsers; never put a secret key here. |

### Optional features

| Variables | Enables | Rule |
| --- | --- | --- |
| `ORIGIN`, `RESEND_API_KEY`, `RESET_EMAIL_FROM` | Password-recovery email | Configure all three or none. The sender must be verified with Resend. |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `MAIL_FROM` | Verification codes over Gmail SMTP | Both credentials together. Use a 16-character app password, not the account password. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Verification codes through another provider | `SMTP_USER` and `SMTP_PASS` together. Defaults target Gmail on port 465. |
| `PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Bot protection | Both together. Without them, development logs a warning and skips the check; production refuses the protected requests. |
| `SEED_TEST_ACCOUNTS`, `SEED_TEST_PASSWORD` | Deterministic test accounts | Opt-in only. Never enable on a real production database. |
| `DATABASE_URL` | Direct PostgreSQL access | Used by the ORM, scripts and local Vite mode. Composer deployments bind the database through `module.ts` instead. |
| `PRISMA_SERVICE_TOKEN`, `PRISMA_WORKSPACE_ID` | Composer deploy CLI | Only for `bun run deploy`. Never commit them. |

### Valkey resolution order

The first match wins:

1. `UPSTASH_REDIS_TCP_URL` — a full `rediss://` URL.
2. `VALKEY_URL` — an explicit local or self-hosted URL. **This deliberately beats the Upstash REST pair**, so local development never consumes a production quota.
3. `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` — the app derives `rediss://default:<token>@<host>:6379` for pub/sub.

`VALKEY_URL` is a local fallback in the deployment contract, not the recommended hosted configuration. The hosted path is the Upstash pair.

## Scripts

| Command | What it does |
| --- | --- |
| `bun run dev` | Vite development server (requires `DATABASE_URL`). |
| `bun run dev:composer` | Build and run against a Composer-provisioned database. |
| `bun run composer:dev` | Run Composer against an existing build, without rebuilding. |
| `bun run build` | Adapter-node production build plus the Composer entry. |
| `bun run start` | Run the built server (`bun build/index.js`). |
| `bun run preview` | Preview the Vite build. |
| `bun run check` | `svelte-check` over the whole project. |
| `bun run check:watch` | The same check in watch mode. |
| `bun test` | Unit tests — no database required. |
| `bun run check:data` | Fails if a Supabase post points at a missing user. |
| `bun run check:chat` | Exercises the chat consent rules against the database. |
| `bun run check:notifications` | Exercises friend-request, active/pending chat, and post-reaction notifications against PostgreSQL and Valkey. |
| `bun run check:auth` | Exercises login limits and reset tokens against Valkey. |
| `bun run ws:check <url>` | Probes whether an edge forwards WebSocket upgrades to the app. |
| `bun run seed` | Creates or refreshes the five deterministic accounts. |
| `bun run seed:social` | Seeds communities, follows and friend requests for local development. |
| `bun run db:update` | Applies the Prisma contract to the configured database. |
| `bun run db:init` | Initialises a fresh Prisma database. |
| `bun run migrate` | Runs the Prisma migration workflow. |
| `bun run contract:emit` | Regenerates the contract client after editing `prisma/contract.prisma`. |
| `bun run deploy` | Builds and deploys to Prisma Compute. |
| `bun run composer:deploy` | Deploys without rebuilding. |
| `bun run migration:plan` / `show` / `status` | Inspect migration state. |

The database-backed checks expect a reachable PostgreSQL and Valkey. `check:chat` and `check:auth` load their modules through Vite so they see SvelteKit's `$env` and `$lib` aliases.

## Project layout

```text
Feed/
├─ src/
│  ├─ routes/
│  │  ├─ +page.*                  guest feed
│  │  ├─ Auth/                    sign-in
│  │  ├─ sign-up/                 canonical three-step onboarding
│  │  ├─ reset-password/          request and consume reset links
│  │  ├─ [id]/                    signed-in shell: feed, profile, chat
│  │  │  ├─ UserProfile/          profile, friends, communities, settings
│  │  │  └─ main/[chatId]/        one conversation
│  │  ├─ search/                  people search
│  │  ├─ dev/                     development-only tools (404 in production)
│  │  ├─ healthz/ readyz/ ws/     probes and realtime health
│  │  └─ api/Email_Services/      verification template and Gmail preview
│  ├─ lib/
│  │  ├─ components/              feed, composer, chat, signup, Turnstile
│  │  ├─ server/                  data, auth, chat, realtime, mail, Valkey
│  │  ├─ password-policy.ts       shared browser/server password rule
│  │  └─ search.ts                query normalisation and escaping
│  ├─ app.html
│  └─ hooks.server.ts             session, clients, headers, error logging
├─ prisma/
│  ├─ contract.prisma             schema of record
│  └─ seed.ts                     deterministic accounts
├─ supabase/migrations/           UserPosts32 table, RLS and grants
├─ scripts/                       seeds and database-backed checks
├─ module.ts / service.ts         Prisma Composer deployment
├─ Dockerfile / compose.yaml      container build and local services
└─ static/
```

The CI workflow lives at the repository root in `.github/workflows/ci.yml` and runs with `working-directory: Feed`.

## How it works

### Publishing a post

1. The composer posts a title and body to the profile page's publish action.
2. The server validates length and ownership, then writes a **pending** post into Valkey's sorted set — the request does not wait for Supabase.
3. The post is visible immediately on the author's own profile as pending.
4. A single-flight worker picks it up after the queue delay (about a minute), inserts it into Supabase with the secret key, caches it, and clears the pending entry.
5. If the insert fails, the entry stays queued and is retried; the post is never lost between the two stores.

The queue is at-least-once by design, so publishing is idempotent: every queued post carries a stable `clientId`, and the unique index on `UserPosts32."clientId"` turns a replay into a no-op instead of a duplicate.

### Chat consent

```mermaid
stateDiagram-v2
    [*] --> active: already friends
    [*] --> pending: not friends
    pending --> active: recipient accepts
    pending --> declined: recipient declines
    active --> active: messages flow both ways
    declined --> [*]
```

- A pending conversation shows the request to both people, but only the requester can write. The messages are held.
- Only the person who was asked can accept or decline. The requester cannot answer their own request, and a third party cannot answer it either.
- Accepting releases the held messages to both sides. Declining is one-way: reads and writes are refused for both participants, even from a stale page or a crafted form.
- Messages are written to PostgreSQL first and then published through Valkey. If the publish fails, the page falls back to polling every four seconds; the message is already safe.

### Sign-in protection

- 20 attempts per IP per 15 minutes.
- Five consecutive failures for one account start a lock that begins at 60 seconds and doubles up to 15 minutes.
- A successful login clears the account's failure state.
- If Valkey cannot answer, login returns `503` rather than disabling the limit. This is a deliberate fail-closed trade-off: Valkey is a login dependency, and the readiness probe reports it.

### Account recovery and verification

- Reset links are random 43-character tokens, valid for 30 minutes, single use, and stored only as hashes in Valkey.
- Reset requests are limited to 10 per IP and 3 per email address per hour.
- Email verification uses a six-digit code valid for ten minutes, with a 60-second resend cooldown and five attempts per user. A verified address is unique across the platform.
- Passwords are at least 12 characters with one uppercase letter, one number and one special character — enforced identically in the browser and in every server action that sets a password.

## Security model

| Control | Implementation |
| --- | --- |
| Sessions | `iron-session`, encrypted cookie, `HttpOnly`, `SameSite=Lax`, `Secure` on HTTPS, 7-day lifetime. The user id is locked so routes cannot rewrite it. |
| Passwords | PBKDF2-SHA256, 310,000 iterations, 16-byte random salt, constant-time comparison. |
| Login limits | Per-IP window and per-account exponential backoff, enforced in Valkey. Fail-closed. |
| Reset tokens | Hashed at rest, single use, 30-minute expiry, per-IP and per-address request limits. |
| Bot protection | Turnstile on signup, login, reset requests and verification-email requests. Production refuses protected requests when the keys are missing. |
| Browser headers | Report-only CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, strict referrer policy, minimal permissions policy, HSTS only over HTTPS. |
| Data access | Supabase RLS: public `select`, writes revoked from `anon` and `authenticated`. The server uses the secret key; the publishable key is read-only. |
| Secrets | The Supabase service key, SMTP password, Resend key, Turnstile secret and session password are server-only. Only `PUBLIC_`-prefixed values reach the browser. |
| Failure modes | A cache outage degrades reads to PostgreSQL and refuses logins; it never silently disables a security check. |

The CSP is report-only until the inline SvelteKit bootstrap is covered by a nonce or hash. The promotion steps are documented in `src/lib/server/security-headers.ts`.

## Testing and quality gates

```bash
bun run check          # Svelte and TypeScript checks
bun run test:unit      # fast pure-function tests with Bun
bun run test:api       # HTTP integration checks with Playwright
bun run test:e2e       # Chromium browser flows with Playwright
bun run test:playwright # all Playwright projects
bun run test:all       # checks, unit tests, API tests, and browser tests
bun run build          # production build
```

Install the browser once before running Playwright locally:

```bash
bunx playwright install --only-shell chromium
```

The test pyramid keeps Bun for the fast existing unit suite and also runs representative pure-logic tests through Playwright's unit project. Playwright covers HTTP integration and real-browser E2E behavior. It starts a test-mode Vite server on port `4173`; signup coverage deliberately stops before account creation, so it does not need a database, mail service, or Turnstile credentials. CI supplies a disposable Valkey service and test-only environment values. `bun run test:ui` opens Playwright's interactive runner, and `bun run test:report` opens the last HTML report.

Database-backed checks:

```bash
bun run check:data   # Supabase posts ↔ PostgreSQL users
bun run check:chat   # consent rules, reads and writes
bun run check:notifications # inbox records and notification outbox events
bun run check:auth   # login limits, reset tokens, single use
```

`check:chat` creates disposable rows and removes them in a `finally` block. `check:auth` uses unique throwaway IPs and email addresses whose Valkey keys expire on their own; point it at a local Valkey, not the deployment's Upstash database. Neither check modifies existing data.

CI runs type checking, unit tests, API integration checks, Chromium E2E tests, and the production build on every push and pull request. Playwright traces, screenshots, and the HTML report are uploaded when a run fails.

## Deployment

### Prisma Compute

```bash
bun run deploy
```

The deploy command builds the framework output, provisions Prisma Postgres when selected, applies migrations and deploys the app. `module.ts` binds the service to its managed database; `service.ts` validates that the environment is complete before the app starts.

The CLI also needs `PRISMA_SERVICE_TOKEN` and `PRISMA_WORKSPACE_ID`. Set the build-time `PUBLIC_SUPABASE_*` values in the environment that runs the deploy, and the runtime values (`SESSION_PASSWORD`, Valkey, `SUPABASE_SERVICE_ROLE_KEY`, optional mail/Turnstile) in the service environment.

### Docker

The image is a two-stage Bun build. See [Option C](#option-c-docker) for the full command. The runtime stage contains `build/`, `node_modules/` and `package.json`; it does not contain the build-time placeholder secrets.

### Health probes

| Endpoint | Checks | Use |
| --- | --- | --- |
| `GET /healthz` | HTTP process only | Liveness. Never restarts on a dependency outage. |
| `GET /readyz` | PostgreSQL query and Valkey status | Readiness. Returns `503` with a JSON body naming the failing dependency. |
| `GET /ws/health` | Realtime attachment, `/ws` path and Valkey source | Diagnoses a proxy that strips WebSocket upgrades. |
| `bun run ws:check <url>` | Sends a real upgrade through the edge | Distinguishes “the app refused it” from “the edge swallowed it”. |

### Supabase setup

Posts live in `public."UserPosts32"`, separately from the PostgreSQL database that holds accounts. Provision a project with [`supabase/migrations/20261024000000_user_posts.sql`](supabase/migrations/20261024000000_user_posts.sql) using the SQL editor, `supabase db push`, or `psql`. The migration creates the table and index, enables RLS, allows public reads and revokes write privileges from the publishable key.

Then set `SUPABASE_SERVICE_ROLE_KEY` on the server. Without it the app falls back to the publishable key: reads still work, but publishing is rejected once RLS is active. Verify the policy with:

```sql
select policyname, cmd, roles from pg_policies
where schemaname = 'public' and tablename = 'UserPosts32';
```

### Test accounts

`bun run seed` creates five deterministic accounts with ids 1–5. The ids match the demo posts already in Supabase, which have no foreign key back to PostgreSQL.

| Id | Email | Username | Name | Password |
| -- | ----- | -------- | ---- | -------- |
| 1 | `alice@prisma.io` | `alice` | Alice | `OrbitTest!2026` |
| 2 | `bob@prisma.io` | `bob` | Bob | `OrbitTest!2026` |
| 3 | `carol@prisma.io` | `carol` | Carol | `OrbitTest!2026` |
| 4 | `dave@prisma.io` | `dave` | Dave | `OrbitTest!2026` |
| 5 | `erin@prisma.io` | `erin` | Erin | `OrbitTest!2026` |

Set `SEED_TEST_PASSWORD` to override the documented password; it must satisfy the normal password policy. Re-running the seed refreshes the accounts and resets their passwords. Set `SEED_TEST_ACCOUNTS=true` only on a test deployment to run the same seed at startup.

### Pre-flight checklist

- [ ] `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY` were present at build time.
- [ ] `SESSION_PASSWORD` is 32+ random characters.
- [ ] Valkey is reachable and has quota; login is fail-closed.
- [ ] The Supabase migration is applied and `SUPABASE_SERVICE_ROLE_KEY` is set.
- [ ] `ORIGIN` is the public HTTPS origin.
- [ ] Mail and Turnstile values are either complete or absent.
- [ ] `/healthz`, `/readyz` and `/ws/health` answer as expected.
- [ ] `bun run check:data` passes.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `SESSION_PASSWORD must be set to a value of at least 32 characters` | Missing or short secret | Generate one: `openssl rand -base64 48`. |
| Login returns `503` | Valkey unreachable or over quota | Check `/readyz`, the Upstash quota, and the connection variables. The limit fails closed on purpose. |
| Feed is empty or logs `401 Invalid API key` | The publishable key is missing or invalid, or a non-API token was supplied as the service key | Set `PUBLIC_SUPABASE_URL` and a valid `PUBLIC_SUPABASE_PUBLISHABLE_KEY`; use `sb_secret_...` or a legacy JWT for the service key. Put an `sbp_...` token in `SUPABASE_ACCESS_TOKEN`, never in the service key. |
| Published posts never appear | Missing service key, RLS not applied, or the queue is still waiting | Check the startup warning, apply the migration, and remember the write-behind delay of about a minute. |
| Build fails on `PUBLIC_SUPABASE_*` | Static public values are missing at build time | Set both values in the build environment, then rebuild. |
| Protected requests fail in production | Turnstile keys are missing | Set `PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`, or remove both in development. |
| `ECONNREFUSED 127.0.0.1:5432` with compose | PostgreSQL is published on 5433 | Set `DATABASE_URL=...:5433/feed`. |
| Chat connects but never receives messages | The edge is not forwarding WebSocket upgrades | Run `bun run ws:check https://your-host/ws`; the app falls back to polling. |
| Anonymous Supabase writes still succeed | The RLS migration has not been applied to that project | Apply `supabase/migrations/20261024000000_user_posts.sql`. |
| `check:data` reports orphan posts | Supabase references a user id PostgreSQL does not have | Reconcile the rows or add the account deliberately; do not invent ids. |

## Roadmap

The product is test-ready. These are the known gaps, roughly in priority order:

- **Browser end-to-end tests** and a broader CI gate (Playwright smoke flows for signup, posting and chat).
- **Enforce the CSP** after reviewing report-only violations; remove `'unsafe-inline'` once the bootstrap has a nonce.
- **Pagination for profile posts** and batched reads for the conversation list (the current list issues per-conversation queries).
- **Community invitations, ownership transfer and role moderation**; duplicate names are still allowed.
- **Notifications** — the inbox UI and read state are implemented, with notifications for friend requests and unread messages. Broader event coverage and delivery channels remain to be built out.
- **Billing** — the onboarding plan choice is stored but no payment flow exists.
- **Backup, restore and incident runbooks** for the two data stores.

## Contributing

1. Fork the repository and create a branch from `main`.
2. Install with `bun install` and copy `.env.example` to `.env`.
3. Make the change, then run `bun run check`, `bun test` and `bun run build`.
4. If you touched the data model, run `bun run contract:emit` and include the regenerated contract.
5. Open a pull request that explains the behaviour change, not just the files changed.

Please keep commits focused and use the imperative mood (`Add chat consent guard`, not `added stuff`). Never commit `.env`, real keys, or the contents of `build/` and `.svelte-kit/` — both are ignored.

## License

No license has been chosen for this repository yet. Until one is added, treat the code as proprietary and do not redistribute it. If you want to use Orbit as a starting point, open an issue so a license can be discussed.

---

<div align="center">

Built with SvelteKit, Prisma, PostgreSQL, Valkey and Supabase.

</div>
