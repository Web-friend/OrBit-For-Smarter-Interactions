import postgres from "@prisma/orm-postgres/runtime";

import "temporal-polyfill/global";

import service from "../../../service.ts";
import type { Contract } from "../../../prisma/contract";
import contractJson from "../../../prisma/contract.json" with { type: "json" };

function loadComposerDatabase() {
  try {
    return service.load().database.client;
  } catch {
    return undefined;
  }
}

function getDatabaseUrl(): string | undefined {
  const configuredUrl = process.env.DATABASE_URL?.trim();
  if (!configuredUrl) {
    throw new Error(
      "DATABASE_URL is not set. Create Feed/.env with DATABASE_URL=\"postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public\"."
    );
  }

  const url =
    configuredUrl.length >= 2 &&
    configuredUrl[0] === configuredUrl.at(-1) &&
    (configuredUrl[0] === "'" || configuredUrl[0] === '"')
      ? configuredUrl.slice(1, -1)
      : configuredUrl;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(
      "Invalid DATABASE_URL. Use a PostgreSQL URL such as postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public."
    );
  }

  if (
    !["postgres:", "postgresql:"].includes(parsed.protocol) ||
    !parsed.hostname ||
    parsed.pathname.length <= 1
  ) {
    throw new Error(
      "Invalid DATABASE_URL. It must use the postgres:// or postgresql:// scheme and include a host and database name."
    );
  }

  return parsed.href;
}

const composerDatabase = loadComposerDatabase();
const databaseUrl = composerDatabase ? undefined : getDatabaseUrl();

export const db =
  composerDatabase ??
  (databaseUrl
    ? postgres<Contract>({ contractJson, url: databaseUrl })
    : postgres<Contract>({ contractJson }));

let connection: Promise<void> | undefined;

export function connectDatabase(): Promise<void> {
  connection ??= db.connect().then(() => undefined).catch((error: unknown) => {
    connection = undefined;
    throw error;
  });
  return connection;
}
