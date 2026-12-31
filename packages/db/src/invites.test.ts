import { describe, expect, it } from "vitest";

import {
  findValidInvite,
  generateInviteToken,
  hashInviteToken,
} from "./invites";
import { household, invite, user } from "./schema";
import { createTestDb } from "./testing";

async function insertInvite(
  db: Awaited<ReturnType<typeof createTestDb>>,
  overrides: Partial<typeof invite.$inferInsert> = {},
) {
  const token = generateInviteToken();
  await db
    .insert(user)
    .values({ id: "admin", name: "Ada", email: "ada@example.com" });
  const [householdRow] = await db
    .insert(household)
    .values({ name: "Lovelace", timeZone: "America/Los_Angeles" })
    .returning();
  if (!householdRow) throw new Error("Household insert returned no row");

  await db.insert(invite).values({
    householdId: householdRow.id,
    role: "adult",
    tokenHash: hashInviteToken(token),
    createdByUserId: "admin",
    expiresAt: new Date(Date.now() + 1000 * 60),
    ...overrides,
  });

  return token;
}

describe("generateInviteToken", () => {
  it("never repeats", () => {
    expect(generateInviteToken()).not.toBe(generateInviteToken());
  });
});

describe("findValidInvite", () => {
  it("finds the invite a fresh token points to", async () => {
    const db = await createTestDb();
    const token = await insertInvite(db);

    const found = await findValidInvite(db, token);

    expect(found?.role).toBe("adult");
  });

  it("returns nothing for a token that was never issued", async () => {
    const db = await createTestDb();

    expect(await findValidInvite(db, "not-a-real-token")).toBeUndefined();
  });

  it("returns nothing once the invite has expired", async () => {
    const db = await createTestDb();
    const token = await insertInvite(db, {
      expiresAt: new Date(Date.now() - 1000),
    });

    expect(await findValidInvite(db, token)).toBeUndefined();
  });

  it("returns nothing once the invite has been used", async () => {
    const db = await createTestDb();
    const token = await insertInvite(db, { usedAt: new Date() });

    expect(await findValidInvite(db, token)).toBeUndefined();
  });

  it("returns nothing once the invite has been revoked", async () => {
    const db = await createTestDb();
    const token = await insertInvite(db, { revokedAt: new Date() });

    expect(await findValidInvite(db, token)).toBeUndefined();
  });
});
