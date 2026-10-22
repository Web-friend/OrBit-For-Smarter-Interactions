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

## Deploy

```bash
bun run deploy
```

The deploy script builds the framework output, provisions Prisma Postgres when selected, applies migrations, and deploys the app to Prisma Compute.

The starter users are inserted idempotently from `prisma/seed.ts` on the first database query through the Composer service binding.


## Prisma

- Contract: `prisma/contract.prisma`
- Prisma and Composer config: `prisma.config.ts`
- Composer app: `module.ts` and `service.ts`

After changing the contract, run:

```bash
bun run contract:emit
```

To use the framework's development server directly, run `bun run dev`. This direct mode requires `DATABASE_URL`.
