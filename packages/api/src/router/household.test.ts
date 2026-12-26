import { describe, expect, it } from "vitest";

import type { Database } from "@family/db/client";
import { user } from "@family/db/schema";
import { createTestDb } from "@family/db/testing";

import { appRouter } from "../root";
import { createCallerFactory, createTRPCContext } from "../trpc";

const createCaller = createCallerFactory(appRouter);

/** Fakes a signed-in User: a session, backed by a real User row for the FK. */
async function callerFor(
  db: Database,
  opts: { userId: string; name: string; activeHouseholdId?: string },
) {
  await db
    .insert(user)
    .values({
      id: opts.userId,
      name: opts.name,
      email: `${opts.userId}@example.com`,
    })
    .onConflictDoNothing();

  return createCaller(
    createTRPCContext({
      db,
      session: {
        user: {
          id: opts.userId,
          name: opts.name,
          email: `${opts.userId}@example.com`,
        },
      },
      activeHouseholdId: opts.activeHouseholdId ?? null,
    }),
  );
}

describe("household.create", () => {
  it("makes the signed-in User its Admin", async () => {
    const db = await createTestDb();
    const caller = await callerFor(db, { userId: "u1", name: "Ada" });

    const household = await caller.household.create({
      name: "Lovelace",
      timeZone: "America/Los_Angeles",
    });

    expect(household.name).toBe("Lovelace");

    const asMember = await callerFor(db, {
      userId: "u1",
      name: "Ada",
      activeHouseholdId: household.id,
    });
    await expect(asMember.household.get()).resolves.toMatchObject({
      id: household.id,
    });
  });

  it("rejects a time zone that is not an IANA name", async () => {
    const db = await createTestDb();
    const caller = await callerFor(db, { userId: "u1", name: "Ada" });

    await expect(
      caller.household.create({ name: "Lovelace", timeZone: "Nowhere" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("household.get", () => {
  it("rejects a Household the User has no unarchived Member in", async () => {
    const db = await createTestDb();
    const owner = await callerFor(db, { userId: "u1", name: "Ada" });
    const household = await owner.household.create({
      name: "Lovelace",
      timeZone: "America/Los_Angeles",
    });

    const outsider = await callerFor(db, {
      userId: "u2",
      name: "Grace",
      activeHouseholdId: household.id,
    });

    await expect(outsider.household.get()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("rejects when no active Household is set", async () => {
    const db = await createTestDb();
    const caller = await callerFor(db, { userId: "u1", name: "Ada" });

    await expect(caller.household.get()).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });
});

describe("household.listMine", () => {
  it("lists only Households the User has an unarchived Member in", async () => {
    const db = await createTestDb();
    const ada = await callerFor(db, { userId: "u1", name: "Ada" });
    const lovelace = await ada.household.create({
      name: "Lovelace",
      timeZone: "America/Los_Angeles",
    });

    const grace = await callerFor(db, { userId: "u2", name: "Grace" });
    await grace.household.create({
      name: "Hopper",
      timeZone: "America/New_York",
    });

    const mine = await ada.household.listMine();

    expect(mine.map((household) => household.id)).toEqual([lovelace.id]);
  });
});
