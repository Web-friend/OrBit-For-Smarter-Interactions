import { db } from "./db.ts";
import { seed } from "../../../prisma/seed.ts";

export { db };

export async function listUsers(limit = 10) {
  await seed();

  const rows = await (db.orm.public.User.select as any)(
    "id",
    "email",
    "username",
    "name",
    "createdAt"
  )
    .limit(limit)
    .all();

  return (rows as Array<any>).map((user: any) => ({
    id: String(user.id),
    email: user.email,
    username: user.username ?? null,
    name: user.name ?? null,
    createdAt: user.createdAt,
  }));
}

export const users = listUsers;

export type StarterUser = Awaited<ReturnType<typeof listUsers>>[number];
