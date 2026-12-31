import { describe, expect, it } from "vitest";

import { createTestDb } from "@family/db/testing";

import { callerFor, householdWithAdult } from "./test-helpers";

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

  it("rejects when the User has no Household at all", async () => {
    const db = await createTestDb();
    const caller = await callerFor(db, { userId: "u1", name: "Ada" });

    await expect(caller.household.get()).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("falls back to the User's own Household when the client sends none", async () => {
    const db = await createTestDb();
    const setup = await callerFor(db, { userId: "u1", name: "Ada" });
    const household = await setup.household.create({
      name: "Lovelace",
      timeZone: "America/Los_Angeles",
    });

    // A browser that has just signed in sends no active Household.
    const freshlySignedIn = await callerFor(db, { userId: "u1", name: "Ada" });

    await expect(freshlySignedIn.household.get()).resolves.toMatchObject({
      id: household.id,
    });
  });
});

describe("household.update", () => {
  it("lets an Admin rename the Household and change its time zone", async () => {
    const db = await createTestDb();
    const { adminCaller, household } = await householdWithAdult(db);

    const updated = await adminCaller.household.update({
      name: "Hopper",
      timeZone: "America/New_York",
    });

    expect(updated).toMatchObject({
      id: household.id,
      name: "Hopper",
      timeZone: "America/New_York",
    });
  });

  it("refuses an Adult", async () => {
    const db = await createTestDb();
    const { adultCaller } = await householdWithAdult(db);

    await expect(
      adultCaller.household.update({
        name: "Hopper",
        timeZone: "America/New_York",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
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
