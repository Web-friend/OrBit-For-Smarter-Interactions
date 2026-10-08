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
