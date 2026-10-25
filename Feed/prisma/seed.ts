import { connectDatabase, db } from "../src/lib/server/db.ts";
import { hashPassword } from "../src/lib/server/password.ts";
import { passwordProblem } from "../src/lib/password-policy.ts";

/** The password used when `SEED_TEST_PASSWORD` is not set. */
export const DEFAULT_TEST_ACCOUNT_PASSWORD = "OrbitTest!2026";

/**
 * Deterministic demo accounts.
 *
 * The ids are deliberate, not an optimisation: the Supabase `UserPosts32`
 * table was populated with author ids 1-5 and has no foreign key back to
 * PostgreSQL. Seeding all five ids keeps those posts linked to real profiles.
 * A fresh database gets the same ids, so the two stores stay aligned.
 *
 * These accounts are for test environments only. The deployment decides
 * whether to create them by setting `SEED_TEST_ACCOUNTS=true`.
 */
export const SEED_TEST_ACCOUNTS = [
  {
    id: 1,
    email: "alice@prisma.io",
    username: "alice",
    name: "Alice",
    description: "Alice is a seeded test account for the Orbit feed.",
    workspaceType: "Personal",
    selectedPlan: "Basic",
    skills: ["Testing", "Svelte"],
  },
  {
    id: 2,
    email: "bob@prisma.io",
    username: "bob",
    name: "Bob",
    description: "Bob is a seeded test account for the Orbit feed.",
    workspaceType: "Team",
    selectedPlan: "Elegant Member",
    skills: ["Testing", "PostgreSQL"],
  },
  {
    id: 3,
    email: "carol@prisma.io",
    username: "carol",
    name: "Carol",
    description: "Carol is a seeded test account for the Orbit feed.",
    workspaceType: "Personal",
    selectedPlan: "Master Member",
    skills: ["Testing", "Design"],
  },
  {
    id: 4,
    email: "dave@prisma.io",
    username: "dave",
    name: "Dave",
    description: "Dave is a seeded test account for the Orbit feed.",
    workspaceType: "Team",
    selectedPlan: "Basic",
    skills: ["Testing"],
  },
  {
    id: 5,
    email: "erin@prisma.io",
    username: "erin",
    name: "Erin",
    description: "Erin is a seeded test account for the Orbit feed.",
    workspaceType: "Personal",
    selectedPlan: "Elegant Member",
    skills: ["Testing"],
  },
] as const;

let pendingSeed: Promise<void> | undefined;

/** Reads and validates the password shared by the seeded test accounts. */
function testAccountPassword(): string {
  const password =
    process.env.SEED_TEST_PASSWORD?.trim() || DEFAULT_TEST_ACCOUNT_PASSWORD;
  const problem = passwordProblem(password);

  if (problem) {
    throw new Error(
      `SEED_TEST_PASSWORD does not meet the password policy: ${problem}`,
    );
  }

  return password;
}

async function runSeed(): Promise<void> {
  await connectDatabase();

  const password = testAccountPassword();
  const passwordHashes = await Promise.all(
    SEED_TEST_ACCOUNTS.map(() => hashPassword(password)),
  );

  await db.transaction(async (tx) => {
    for (const [index, account] of SEED_TEST_ACCOUNTS.entries()) {
      const accountById = await tx.orm.public.User.where({
        id: account.id,
      }).first();

      if (accountById && accountById.email !== account.email) {
        throw new Error(
          `Cannot seed ${account.email}: user id ${account.id} already belongs to ${accountById.email}.`,
        );
      }

      const accountByEmail = await tx.orm.public.User.where({
        email: account.email,
      }).first();

      if (accountByEmail && accountByEmail.id !== account.id) {
        throw new Error(
          `Cannot seed ${account.email}: the account already exists with id ${accountByEmail.id}, expected id ${account.id}.`,
        );
      }

      await tx.orm.public.User.upsert({
        create: {
          id: account.id,
          email: account.email,
          username: account.username,
          name: account.name,
          description: account.description,
          workspaceType: account.workspaceType,
          selectedPlan: account.selectedPlan,
          skills: [...account.skills],
          password: passwordHashes[index],
        },
        update: {
          username: account.username,
          name: account.name,
          description: account.description,
          workspaceType: account.workspaceType,
          selectedPlan: account.selectedPlan,
          skills: [...account.skills],
          password: passwordHashes[index],
        },
        conflictOn: { email: account.email },
      });
    }
  });

  // The explicit ids bypass the auto-increment sequence. Move the sequence to
  // the highest id in use so the next ordinary signup cannot collide with id 4
  // or 5.
  const plan = db.raw.sql`
    SELECT setval(
      pg_get_serial_sequence('"User"', 'id'),
      COALESCE((SELECT MAX(id) FROM "User"), 1),
      true
    )
  `.affectedCount().build();

  await db.runtime().execute(plan);
}

/**
 * Creates or refreshes the deterministic test accounts.
 *
 * The promise is cached for the life of the process. The deployment can call
 * this from the server `init` hook by setting `SEED_TEST_ACCOUNTS=true`; the
 * standalone `bun run seed` script calls the same function.
 */
export function seed(): Promise<void> {
  pendingSeed ??= runSeed().catch((error: unknown) => {
    pendingSeed = undefined;
    throw error;
  });
  return pendingSeed;
}
