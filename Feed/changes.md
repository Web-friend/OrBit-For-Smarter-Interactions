# Signup-to-PostgreSQL changes

## Summary

Signup now has a server-side path intended to store the account and the data
collected across the three signup steps in PostgreSQL through this project's
Prisma 8 PostgreSQL runtime. Finishing the UI is no longer represented as a
local-only success state. The server validates the submitted values, hashes the
password, checks for existing accounts, and creates the user record.

## What changed

### `src/routes/sign-in/+page.svelte`

- Added a required email field to the first signup step. Email was required by
  the existing `User` contract/database but was not collected by the form.
- Added a 12-character browser-side minimum for the password. The server
  independently enforces the same minimum.
- Added SvelteKit page action typing and reads the action result through the
  page's `form` prop.
- Replaced the previous local-only finish behavior with a POST to the named
  `register` action (`?/register`).
- Used SvelteKit's `enhance` action so server responses update the page without
  navigating away from the multistep form.
- The final form sends email, username, password, workspace focus, profile
  description, selected plan, terms state, and one repeated `skills` value for
  each selected skill.
- Changed the completion display to appear only after the server reports a
  successful save. Server validation failures are shown as an alert.
- Removed the old message saying the page was a frontend-only preview.

### `src/routes/sign-in/+page.server.ts`

- Added the `register` SvelteKit form action used by the final signup form.
- Validates values on the server; the browser's validation is not relied on as
  the trust boundary.
- Checks email syntax and length, username presence and length, password
  length, the 100-word description requirement, workspace and plan values, and
  that submitted skills are allowed and not duplicated.
- Checks that the terms checkbox was submitted as accepted.
- Normalizes email to lowercase and checks for an existing email and username
  before inserting, returning user-facing conflict messages for duplicates.
- Hashes passwords using Node's built-in `scrypt` with a fresh random salt.
  Only the encoded scrypt hash is written to the password field; plaintext
  passwords are not stored.
- Writes through the repository's Prisma 8 API,
  `db.orm.public.User.create(...)`, using `src/prisma/db.ts`. The old import of
  `$lib/prisma` was not a valid database-client path in this project.

### `src/prisma/contract.prisma`

- Added nullable `workspaceType` and `selectedPlan` fields to `User` so the
  signup choices have database columns to map to.
- Gave `skills` an empty-array default so adding the non-null array column can
  initialize existing user rows during the schema migration.
- Kept the existing Prisma 8 timestamp declaration syntax. This project uses a
  Prisma 8 data contract, not the classic Prisma Client schema format.
- The existing contract already declares email, username, description,
  password, and skills, so those fields are written by the new action as well.

### `vite.config.ts`

- Loads the active Vite mode's `.env` files from the directory containing
  `vite.config.ts` (the `Feed` project root), rather than relying on whichever
  directory the dev command was launched from. Places `DATABASE_URL` in
  `process.env` without exposing the URL as a client-side `VITE_` variable.
- In development, the `Feed` project's `.env` value takes precedence over a
  stale or unrelated inherited `DATABASE_URL`. For non-development modes, an
  explicit process environment value remains authoritative, with the mode's
  env file as a fallback.

### `src/prisma/db.ts`

- Added server-side `DATABASE_URL` validation before constructing the Prisma 8
  PostgreSQL runtime. Invalid URL syntax or a non-Postgres/missing-host/missing
  database URL now produces a direct configuration error rather than Prisma's
  less-specific URL validation error.
- Trims accidental surrounding whitespace/quotes and passes the parsed URL's
  normalized serialization to the runtime, avoiding failures when quotes were
  included as part of an externally supplied environment value.
- A missing `DATABASE_URL` now also fails immediately with instructions to
  configure `Feed/.env`, rather than creating a client that later fails when
  first used.
- The diagnostic gives the expected PostgreSQL URL shape and does not include
  or log the configured URL or its credentials.
- Follow-up for the Vite error overlay: the URL in `Feed/.env` had a valid
  PostgreSQL URL shape, but the dev process can inherit a different
  `DATABASE_URL` that overrides it. Development mode now selects the project's
  loaded env-file value explicitly so a stale parent-shell/VS Code value does
  not get passed to Prisma.

### `src/routes/sign-upAPI/+page.server.ts`

- Removed the old action, which imported a nonexistent `$lib/prisma` client,
  used the classic `prisma.user.create` API that this repository does not use,
  and did not have a matching signup page submitting its data.
- The signup form now posts to its own `/sign-in` page action instead.

## Signup data flow

1. The user enters email, username, and password on step one.
2. The user selects skills and writes the profile description on step two.
3. The user selects a plan on step three.
4. The final HTML form posts all three steps' values to the SvelteKit server
   action.
5. The server validates each value, rejects duplicate email/username values,
   hashes the password, and calls the Prisma 8 PostgreSQL ORM to insert the
   `User`.
6. The page shows its success state only after the insert completes. A
   validation/duplicate response is shown on the form instead.

## Database and generated contract follow-up required

This workspace did not have `node_modules`, Bun, or a `.env` file, and
`DATABASE_URL` was not present in the process environment. Consequently I
could not run Prisma's contract generator, migration planner, database
migration, Svelte type-check, or build. No database was contacted or modified.

There is also a pre-existing generated-contract mismatch that must be fixed
before the new write can compile and run: `src/prisma/contract.prisma` describes
signup fields such as `password`, `description`, and `skills`, while the checked
in generated `src/prisma/contract.json` and `src/prisma/contract.d.ts` currently
describe a `User` with only `id`, `email`, `username`, `name`, and timestamps.
The initial checked-in migration likewise creates only that smaller set of
columns. The JSON and declaration are generated outputs; they should not be
hand-edited.

Before running the app with the database:

1. In the `Feed` project directory, copy `.env.example` to `.env` and set
   `DATABASE_URL` to the PostgreSQL connection string. Ensure it uses
   `postgresql://` or `postgres://`, includes a host, and names the database
   after the host. Replace the sample URL values with those from your provider.
   The Vite config loads it for the app. For Prisma CLI
   commands, export the same variable in the shell (or prefix each command with
   `DATABASE_URL=...`); do not commit the real connection string.
2. Use the repository's pinned Bun version and install the dependencies from
   `package.json`/`bun.lock` if they are not already installed.
3. Regenerate the Prisma contract from its source:

   ```sh
   bun run contract:emit
   ```

4. Plan and inspect a migration that brings the actual PostgreSQL schema in
   line with the contract (including `description`, `password`, `skills`,
   `workspaceType`, and `selectedPlan`, plus the contract's uniqueness rules).
   Use the repository's Prisma migration commands and review the plan before
   applying it. Do not apply a schema change to a production database without
   first confirming the target and reviewing the migration.
5. After the contract has been emitted and the migration has been applied to a
   development database, run:

   ```sh
   bun run check
   bun run build
   ```

The duplicate pre-check improves the user-facing error, but database unique
constraints are still required to prevent two simultaneous requests from
creating the same email or username. Email is lowercased by the action before
checking and saving.

## Password verification note

The signup code stores hashes in the format `scrypt$<salt-hex>$<hash-hex>`.
The sign-in/authentication path must verify passwords using the same scrypt
parameters and a constant-time comparison. This change only implements
registration persistence; it does not add or alter login verification.
