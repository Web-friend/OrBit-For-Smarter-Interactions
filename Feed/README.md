# feed

A minimal svelte app with Prisma 8 and Prisma Composer.

## Run locally

```bash
bun run dev:composer
```

This builds the app and starts it with Composer. PostgreSQL projects get a local Prisma Postgres database and apply the contract automatically.

## Run locally with Podman

Start PostgreSQL and Valkey:

```bash
podman compose up -d
```

Run the app against it:

```bash
DATABASE_URL="postgresql://feed:feed_dev_password@localhost:5433/feed" VALKEY_URL="redis://localhost:6379" bun run dev
```

If you use a `.env` file instead, set `DATABASE_URL` to port `5433` and `VALKEY_URL` to `redis://localhost:6379` to match the host ports in `compose.yaml`.

Stop the local services when you're done:

```bash
podman compose down
```

PostgreSQL and Valkey use persistent volumes, so their data remains after stopping the containers. The PostgreSQL credentials in `compose.yaml` are for local development only.

## Hosted Valkey (Upstash)

The app uses Upstash when its credentials are in the environment:

```bash
UPSTASH_REDIS_REST_URL="https://<database>.upstash.io"
UPSTASH_REDIS_REST_TOKEN="<token>"
```

The REST URL and token are enough. Upstash exposes the same database over the
normal Redis protocol on port 6379 with TLS, which is what `iovalkey` needs for
pub/sub, so the app derives `rediss://default:<token>@<host>:6379` itself. Set
`UPSTASH_REDIS_TCP_URL` to a full `rediss://` URL to override the derivation.

When the Upstash variables are set they take precedence over `VALKEY_URL`.
Comment them out to use the local container from `compose.yaml`.

## Authentication protection and password recovery

Login attempts are rate-limited in Valkey: 20 attempts per IP in 15 minutes,
with escalating account backoff after five consecutive failures. Login is
refused with a temporary-unavailable response if Valkey cannot enforce the
limits; it does not silently disable this protection.

Password recovery sends single-use links that expire after 30 minutes. Configure
Resend and the app's canonical origin in the deployment environment:

```text
RESEND_API_KEY=<Resend API key>
RESET_EMAIL_FROM=<verified sender, for example Orbit <no-reply@example.com>>
ORIGIN=https://your-app.example
```

Reset requests are limited to 10 per IP and 3 per email address per hour.
Configure a verified sender domain in Resend before enabling recovery in a
deployed environment.

### Email verification

Accounts can prove ownership of a mailbox from profile Settings. The server
sends a six-digit code that is valid for ten minutes, stores it in
`VerificationToken`, and records the address in `VerifiedMail` once the code is
accepted. Requesting another code replaces the previous one, with a 60-second
cooldown and five failed attempts per user. A verified address is unique across
the platform, so two accounts cannot claim the same mailbox.

Delivery reuses the Gmail account that IMAP already reads, over SMTP with an
app password (a normal Google password is refused):

```text
GMAIL_USER=<gmail address>
GMAIL_APP_PASSWORD=<16-character app password>
# MAIL_FROM=Orbit <you@gmail.com>
```

`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER` and `SMTP_PASS` can point
delivery at another provider instead. In development,
`/api/Email_Services/Verification_Mail?preview=1` renders the exact template
without sending it, and the route without `?preview` lists the newest Gmail
messages so the code can be read.

### CAPTCHA

Cloudflare Turnstile protects login, signup, password-reset requests and
verification-email requests. Set both values in the deployment environment:

```text
PUBLIC_TURNSTILE_SITE_KEY=<widget site key>
TURNSTILE_SECRET_KEY=<widget secret key>
```

The site key is sent to browsers; the secret is server-only. When both are
missing, development skips the check and logs a warning, while a production
build refuses the protected requests instead of silently dropping the
protection. The CSP allows Turnstile's script and frame origins.

Valkey is treated as a cache and a message bus, never as the source of truth:

- every command has a two-second timeout, and every call is raced against a
  hard 2.5-second deadline;
- when the connection is not ready, cache reads miss immediately and the
  database answers, so an unavailable Valkey cannot stall a page;
- a failed announcement falls back to the chat's polling path instead of
  failing the message that was already written to Postgres;
- the write-behind worker runs one poll at a time, so a slow Valkey cannot
  stack overlapping workers.

The health route reports the connection without exposing the token:

```bash
curl http://localhost:5173/ws/health
```

## People search

The header search and `/search?q=…` find accounts by display name or username.
Matching is a case-insensitive substring; `%` and `_` are escaped so they are
matched literally. Email is deliberately not searchable, because matching on it
would turn the box into an account-enumeration oracle.

Guests can search and open profiles. Signed-in visitors can send, cancel,
accept and decline friend requests directly from the results. The header field
also focuses with `Cmd/Ctrl+K`.

## Development area

`/dev` is available only while Vite is serving the app (`bun run dev`). A
production build returns 404 for every `/dev` route. It contains:

- `/dev` — a redacted view of the runtime configuration and links to the probes.
- `/dev/search` — the people search with raw relation and request ids.
- `/dev/playground` — the development-only post list and composer prototype.

## Deploy

```bash
bun run deploy
```

The deploy script builds the framework output, provisions Prisma Postgres when selected, applies migrations, and deploys the app to Prisma Compute.

### Run the built server

```bash
bun run build
bun run start   # bun build/index.js
```

The process listens on `PORT` (adapter-node default `3000`) and uses `ORIGIN`
for its own absolute URLs. Use `GET /healthz` as the liveness probe; it returns
`200 {"status":"ok"}` without touching the database or Valkey. `GET /readyz`
is the readiness probe: it checks PostgreSQL and Valkey and returns `503` when
either is unavailable. `GET /ws/health` reports the realtime/Valkey side
separately. The target deployment is Prisma Composer/Compute (`bun run deploy`);
a different container host would need its own process manager and reverse proxy
for WebSocket upgrades.

### Tests and continuous integration

```bash
bun run check   # svelte-check
bun test        # unit tests (no database needed)
bun run build   # production build
```

The database-backed checks are `bun run check:chat`, `bun run check:auth` and
`bun run check:data`; point them at a local PostgreSQL and Valkey first. The
GitHub Actions workflow at `.github/workflows/ci.yml` (repository root, with
`working-directory: Feed`) runs the check, unit tests and build on every push
and pull request.

### Docker

```bash
docker build Feed -t feed \
  --build-arg PUBLIC_SUPABASE_URL=https://your-project.supabase.co \
  --build-arg PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_replace_me
docker run -p 3000:3000 \
  -e DATABASE_URL='postgresql://…' \
  -e SESSION_PASSWORD='…' \
  -e UPSTASH_REDIS_REST_URL='…' \
  -e UPSTASH_REDIS_REST_TOKEN='…' \
  -e SUPABASE_SERVICE_ROLE_KEY='…' \
  feed
```

`Feed/Dockerfile` uses Bun for both stages and runs `build/index.js`. The
`DATABASE_URL`, `SESSION_PASSWORD` and `VALKEY_URL` build arguments have
placeholder defaults so a clean checkout can build; they are build-stage only
and must be supplied again at run time with real values.



### Deployment configuration

The Composer service validates its runtime inputs before starting the app.
Configure these values in the deployment environment (or the corresponding
stage settings):

| Variable | Requirement | Purpose |
| --- | --- | --- |
| `SESSION_PASSWORD` | Required secret; at least 32 characters | Signs session cookies and protects reset data. |
| `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` | Required together for deployment | Upstash Valkey endpoint and secret used for rate limits and realtime messaging. |
| `UPSTASH_REDIS_TCP_URL` | Optional secret alternative/override | Full Redis TCP URL; if supplied alone, it is the Valkey connection. |
| `VALKEY_URL` | Local Composer dev only | Local Valkey URL alternative; not intended for deployed stages. |
| `ORIGIN`, `RESEND_API_KEY`, `RESET_EMAIL_FROM` | Optional feature; configure all three together | Enables password-recovery links and delivery. The sender must be verified with Resend. |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Optional feature; configure both together | Enables email-verification codes over Gmail SMTP. Use an app password, not the account password. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Optional overrides | Point verification mail at another SMTP provider or change the From line. |
| `PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Recommended; configure both together | Protects login, signup, password reset and verification-email requests with Cloudflare Turnstile. |
| `SEED_TEST_ACCOUNTS` | Optional; defaults to off | Set to `true` only for a test deployment; it creates accounts with known credentials. |
| `SEED_TEST_PASSWORD` | Optional secret | Overrides the documented seed password when test-account seeding is enabled. |
| `SUPABASE_SERVICE_ROLE_KEY` | Required for deployed writes | Server-only project secret key (`sb_secret_...`) or legacy `service_role` JWT used to insert posts. A personal access token (`sbp_...`) is not valid here. Never expose it to the browser or give it a `PUBLIC_` prefix. |

The Supabase `PUBLIC_SUPABASE_URL` and
`PUBLIC_SUPABASE_PUBLISHABLE_KEY` are required **build-time** values, not
runtime Composer inputs. Set them in the environment that runs
`bun run deploy` (or the corresponding CI build) before building. SvelteKit
embeds these public values in the generated client bundle, so changing them
requires a new build and deploy; the publishable key is visible to browsers
and must not be a Supabase secret/service-role key.

`module.ts` binds the app to its Composer-managed database. That binding is the
primary database source; `DATABASE_URL` is only for direct local CLI/dev use
and the app's non-Composer fallback. `VALKEY_URL` is likewise a local Valkey fallback, not intended for deployed
stages. `.env.example` lists placeholders
for local setup and build-time configuration; copy it to `.env` and replace
the placeholders without committing secrets. The current Composer project
region is `us-east-1`; the platform fixes a project's region when it is
created, so it is not a runtime environment parameter.
The Composer deploy CLI separately requires `PRISMA_SERVICE_TOKEN` and
`PRISMA_WORKSPACE_ID`.

### Provision Supabase posts

Posts live in the Supabase table `public."UserPosts32"`, separate from the
PostgreSQL database that holds accounts. Provision a fresh project with the
migration in `supabase/migrations/20261024000000_user_posts.sql` (SQL editor,
`supabase db push`, or `psql`). It creates the table, enables row-level
security, allows public reads, and removes insert/update/delete rights from
the publishable key.

Set `SUPABASE_SERVICE_ROLE_KEY` in the server environment. The app writes posts
with that key and reads with the same client; the publishable key is no longer
used for writes. Without the service key the app falls back to the publishable
key and logs a warning, and the RLS policy then rejects inserts, so
`SUPABASE_SERVICE_ROLE_KEY` is required for a working deployment.

The runtime accepts the project secret key (`sb_secret_...`) or the legacy
`service_role` JWT. A personal access token (`sbp_...`) is a CLI credential,
not an API key: if it is placed in `SUPABASE_SERVICE_ROLE_KEY`, the app logs a
warning and falls back to the publishable key instead of failing every read
with `401 Invalid API key`. Use `SUPABASE_ACCESS_TOKEN` for the CLI instead.

Verify the policy after applying the migration:

```sql
select policyname, cmd, roles from pg_policies
where schemaname = 'public' and tablename = 'UserPosts32';
```

The publishable key should be able to `select` and should receive a permission
error for `insert`, `update`, and `delete`.

### Seed test accounts

Fresh databases are not seeded on the first query. Apply the schema, then run the seed explicitly:

```bash
bun run db:update
bun run seed
```

For a Prisma Compute deployment, set `SEED_TEST_ACCOUNTS=true` in the service environment. The server's `init` hook then runs the same idempotent seed at startup. Leave this unset for a real production environment: the seed creates accounts with a documented password.

The seed creates five deterministic accounts with ids 1-5:

| Id | Email | Username | Name | Password |
| -- | ----- | -------- | ---- | -------- |
| 1 | `alice@prisma.io` | `alice` | Alice | `OrbitTest!2026` |
| 2 | `bob@prisma.io` | `bob` | Bob | `OrbitTest!2026` |
| 3 | `carol@prisma.io` | `carol` | Carol | `OrbitTest!2026` |
| 4 | `dave@prisma.io` | `dave` | Dave | `OrbitTest!2026` |
| 5 | `erin@prisma.io` | `erin` | Erin | `OrbitTest!2026` |

Set `SEED_TEST_PASSWORD` to override the password; it must satisfy the same policy as signup (at least 12 characters, with an uppercase letter, a number, and a special character). Re-running the seed refreshes these accounts and resets their password to the configured value.

The ids are deliberate. The Supabase `UserPosts32` table contains demo posts authored by user ids 1-5 and has no foreign key to PostgreSQL. Keeping the ids stable means those posts continue to resolve to real profiles. If a different account already owns one of those ids, the seed stops with an error instead of silently remapping the posts.

Check the cross-store link after seeding or before a deploy:

```bash
bun run check:data
```

It exits non-zero if a Supabase post points at a user id that PostgreSQL does not have. If it reports an id outside 1-5, reconcile the post rows or add that account deliberately; do not invent a new id. The feed also renders an orphaned post with a non-clickable “Unknown author” label instead of linking to a profile that redirects home.

## Prisma

- Contract: `prisma/contract.prisma`
- Prisma and Composer config: `prisma.config.ts`
- Composer app: `module.ts` and `service.ts`

After changing the contract, run:

```bash
bun run contract:emit
```

To use the framework's development server directly, run `bun run dev`. This direct mode requires `DATABASE_URL`.
