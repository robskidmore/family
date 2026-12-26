import { and, eq, isNull } from "drizzle-orm";

import type { Database } from "./client";
import { instanceSettings } from "./schema";

/** Reads the instance's single settings row, creating it on first read. */
export async function getInstanceSettings(db: Database) {
  await db.insert(instanceSettings).values({}).onConflictDoNothing();
  const [settings] = await db.select().from(instanceSettings).limit(1);
  if (!settings) throw new Error("Instance settings row is missing");
  return settings;
}

/**
 * Generates a VAPID key pair on first call and stores it, so a restart keeps
 * the same keys. `generateKeys` only runs when the instance has none yet.
 */
export async function ensureVapidKeys(
  db: Database,
  generateKeys: () => { publicKey: string; privateKey: string },
) {
  const settings = await getInstanceSettings(db);
  if (settings.vapidPublicKey && settings.vapidPrivateKey) return settings;

  const keys = generateKeys();
  const [updated] = await db
    .update(instanceSettings)
    .set({ vapidPublicKey: keys.publicKey, vapidPrivateKey: keys.privateKey })
    .where(
      and(
        eq(instanceSettings.id, "instance"),
        isNull(instanceSettings.vapidPublicKey),
      ),
    )
    .returning();

  return updated ?? (await getInstanceSettings(db));
}
