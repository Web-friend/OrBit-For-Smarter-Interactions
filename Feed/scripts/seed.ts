/**
 * Runs the deterministic test-account seed outside the application process.
 *
 * Usage:
 *   bun run seed
 *
 * In a deployed environment the server's `init` hook calls the same seed when
 * `SEED_TEST_ACCOUNTS=true` is set.
 */
import { db } from "../src/lib/server/db.ts";
import { seed } from "../prisma/seed.ts";

await seed();
console.info("Seeded deterministic test accounts.");
await db.close();
