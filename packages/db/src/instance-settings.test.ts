import { describe, expect, it } from "vitest";

import { ensureVapidKeys, getInstanceSettings } from "./instance-settings";
import { createTestDb } from "./testing";

describe("instance settings", () => {
  it("exist on a freshly migrated database, with no push keys yet", async () => {
    const db = await createTestDb();

    const settings = await getInstanceSettings(db);

    expect(settings.vapidPublicKey).toBeNull();
    expect(settings.vapidPrivateKey).toBeNull();
  });

  it("are the same row on every read", async () => {
    const db = await createTestDb();

    const first = await getInstanceSettings(db);
    const second = await getInstanceSettings(db);

    expect(second.createdAt).toEqual(first.createdAt);
  });
});

describe("ensureVapidKeys", () => {
  it("generates and stores a key pair when none exists", async () => {
    const db = await createTestDb();
    const keys = { publicKey: "pub", privateKey: "priv" };

    const settings = await ensureVapidKeys(db, () => keys);

    expect(settings.vapidPublicKey).toBe("pub");
    expect(settings.vapidPrivateKey).toBe("priv");
  });

  it("keeps the existing keys on a later call instead of generating new ones", async () => {
    const db = await createTestDb();
    const generateKeys = () => ({ publicKey: "pub", privateKey: "priv" });

    await ensureVapidKeys(db, generateKeys);
    const settings = await ensureVapidKeys(db, () => {
      throw new Error("should not be called again");
    });

    expect(settings.vapidPublicKey).toBe("pub");
    expect(settings.vapidPrivateKey).toBe("priv");
  });
});
