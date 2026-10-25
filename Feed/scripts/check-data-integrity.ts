/**
 * Checks that every post in Supabase points at a real PostgreSQL user.
 *
 * `UserPosts32` lives in Supabase and has no foreign key to the `User` table.
 * The deterministic test accounts use ids 1-5 because the original demo posts
 * were written with those author ids; this check fails if the two stores drift
 * again.
 *
 * Usage:
 *   bun run check:data
 *
 * The process exits with status 1 when it finds orphan posts and status 2 when
 * the Supabase environment is not configured.
 */
import { createClient } from "@supabase/supabase-js";
import { connectDatabase, db } from "../src/lib/server/db.ts";

const PAGE_SIZE = 1000;

const url = process.env.PUBLIC_SUPABASE_URL?.trim();
const key = process.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

if (!url || !key) {
  console.error(
    "PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set to check post authors.",
  );
  process.exitCode = 2;
} else {
  const supabase = createClient(url, key);
  await connectDatabase();

  try {
    const users = await db.orm.public.User.select("id", "email").all();
    const userIds = new Set(users.map((user) => user.id));
    const posts: Array<{ id: number; userId: number; title: string }> = [];

    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await supabase
        .from("UserPosts32")
        .select("id,userId,title")
        .order("id", { ascending: true })
        .range(from, from + PAGE_SIZE - 1);

      if (error) {
        throw new Error(`Could not read UserPosts32: ${error.message}`);
      }

      const page = (data ?? []) as Array<{
        id: number;
        userId: number;
        title: string;
      }>;
      posts.push(...page);

      if (page.length < PAGE_SIZE) break;
    }

    const orphans = posts.filter((post) => !userIds.has(post.userId));

    if (orphans.length > 0) {
      console.error(
        `Found ${orphans.length} orphan post(s) in UserPosts32:`,
      );
      for (const post of orphans) {
        console.error(
          `  post ${post.id} -> userId ${post.userId} (${post.title})`,
        );
      }
      console.error(
        "Run `bun run seed` to create the deterministic author accounts, or reconcile the affected post rows before deploying.",
      );
      process.exitCode = 1;
    } else {
      console.info(
        `Post-author integrity OK: ${posts.length} post(s) resolve to ${users.length} user(s).`,
      );
    }
  } finally {
    await db.close();
  }
}
