import { fileURLToPath } from "node:url";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

export const migrationsFolder = fileURLToPath(
  new URL("../migrations", import.meta.url),
);

/** Applies every pending migration. Safe to run on each boot. */
export async function runMigrations(url: string) {
  // Re-runs log "already exists" notices that mean nothing here.
  const client = postgres(url, { max: 1, onnotice: () => undefined });
  try {
    await migrate(drizzle({ client }), { migrationsFolder });
  } finally {
    await client.end();
  }
}

/**
 * Blocks until another process's `runMigrations` has applied the latest
 * migration, without running migrations itself, since two processes
 * migrating at once could race on the same schema.
 */
export async function waitForMigrations(
  url: string,
  { intervalMs = 1000, timeoutMs = 60_000 } = {},
) {
  const latest = readMigrationFiles({ migrationsFolder }).at(-1);
  if (!latest) return;

  const client = postgres(url, { max: 1, onnotice: () => undefined });
  const deadline = Date.now() + timeoutMs;
  try {
    while (!(await isMigrationApplied(client, latest.hash))) {
      if (Date.now() >= deadline) {
        throw new Error("Timed out waiting for migrations to finish");
      }
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  } finally {
    await client.end();
  }
}

async function isMigrationApplied(client: postgres.Sql, hash: string) {
  try {
    const rows =
      await client`select 1 from drizzle.__drizzle_migrations where hash = ${hash}`;
    return rows.length > 0;
  } catch {
    return false;
  }
}
