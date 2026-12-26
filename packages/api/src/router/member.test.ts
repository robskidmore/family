import { describe, expect, it } from "vitest";

import { createTestDb } from "@family/db/testing";

import { householdWithAdult } from "./test-helpers";

describe("member.list", () => {
  it("excludes archived Members by default", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const kid = await adminCaller.member.create({ displayName: "Charlie" });
    await adminCaller.member.archive({ id: kid.id });

    const members = await adminCaller.member.list({});

    expect(members.map((m) => m.displayName).sort()).toEqual(["Ada", "Grace"]);
  });

  it("lists only archived Members when asked", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const kid = await adminCaller.member.create({ displayName: "Charlie" });
    await adminCaller.member.archive({ id: kid.id });

    const archived = await adminCaller.member.list({ archived: true });

    expect(archived.map((m) => m.displayName)).toEqual(["Charlie"]);
  });

  it("is visible to an Adult", async () => {
    const db = await createTestDb();
    const { adultCaller } = await householdWithAdult(db);

    const members = await adultCaller.member.list({});

    expect(members.map((m) => m.displayName).sort()).toEqual(["Ada", "Grace"]);
  });
});

describe("member.create", () => {
  it("lets an Admin add a Member with no User", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);

    const created = await adminCaller.member.create({
      displayName: "Charlie",
      color: "#ff0000",
    });

    expect(created).toMatchObject({
      displayName: "Charlie",
      color: "#ff0000",
      userId: null,
      role: null,
    });
  });

  it("refuses an Adult", async () => {
    const db = await createTestDb();
    const { adultCaller } = await householdWithAdult(db);

    await expect(
      adultCaller.member.create({ displayName: "Charlie" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("member.update", () => {
  it("lets an Admin change a Member's name and color", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const kid = await adminCaller.member.create({ displayName: "Charlie" });

    const updated = await adminCaller.member.update({
      id: kid.id,
      displayName: "Chuck",
      color: "#00ff00",
    });

    expect(updated).toMatchObject({
      displayName: "Chuck",
      color: "#00ff00",
    });
  });

  it("refuses an Adult", async () => {
    const db = await createTestDb();
    const { adminCaller, adultCaller } = await householdWithAdult(db);
    const kid = await adminCaller.member.create({ displayName: "Charlie" });

    await expect(
      adultCaller.member.update({ id: kid.id, displayName: "Chuck" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("member.archive", () => {
  it("lets an Admin archive a Member", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const kid = await adminCaller.member.create({ displayName: "Charlie" });

    const archived = await adminCaller.member.archive({ id: kid.id });

    expect(archived.archivedAt).not.toBeNull();
  });

  it("refuses an Adult", async () => {
    const db = await createTestDb();
    const { adminCaller, adultCaller } = await householdWithAdult(db);
    const kid = await adminCaller.member.create({ displayName: "Charlie" });

    await expect(
      adultCaller.member.archive({ id: kid.id }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("member.restore", () => {
  it("lets an Admin restore an Archived Member", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const kid = await adminCaller.member.create({ displayName: "Charlie" });
    await adminCaller.member.archive({ id: kid.id });

    const restored = await adminCaller.member.restore({ id: kid.id });

    expect(restored.archivedAt).toBeNull();
    const unarchived = await adminCaller.member.list({});
    expect(unarchived.map((m) => m.displayName)).toContain("Charlie");
  });

  it("refuses an Adult", async () => {
    const db = await createTestDb();
    const { adminCaller, adultCaller } = await householdWithAdult(db);
    const kid = await adminCaller.member.create({ displayName: "Charlie" });
    await adminCaller.member.archive({ id: kid.id });

    await expect(
      adultCaller.member.restore({ id: kid.id }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
