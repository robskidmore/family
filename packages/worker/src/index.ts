import { PgBoss } from "pg-boss";

import { ensureVapidKeys } from "@family/db";
import { createDb } from "@family/db/client";
import { waitForMigrations } from "@family/db/migrate";

import { generateVapidKeys } from "./vapid";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

await waitForMigrations(url);

const db = createDb(url);
await ensureVapidKeys(db, generateVapidKeys);

const boss = new PgBoss(url);
boss.on("error", (error) => console.error(error));
await boss.start();

console.log("worker ready");

// pg-boss's own heartbeat interval keeps the process alive from here.
