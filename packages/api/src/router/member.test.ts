import { describe, expect, it } from "vitest";

import { createAuth } from "@family/auth";
import { eq } from "@family/db";
import { member } from "@family/db/schema";
import { createTestDb } from "@family/db/testing";

import { callerFor, householdWithAdult } from "./test-helpers";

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

  it("refuses to archive the last unarchived Admin", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const members = await adminCaller.member.list({});
    const admin = members.find((m) => m.displayName === "Ada");
    if (!admin) throw new Error("admin not found");

    await expect(
      adminCaller.member.archive({ id: admin.id }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("member.setRole", () => {
  it("lets an Admin promote an Adult to Admin", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const members = await adminCaller.member.list({});
    const adult = members.find((m) => m.displayName === "Grace");
    if (!adult) throw new Error("adult not found");

    const promoted = await adminCaller.member.setRole({
      id: adult.id,
      role: "admin",
    });

    expect(promoted.role).toBe("admin");
  });

  it("lets an Admin demote another Admin to Adult", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const members = await adminCaller.member.list({});
    const adult = members.find((m) => m.displayName === "Grace");
    if (!adult) throw new Error("adult not found");
    await adminCaller.member.setRole({ id: adult.id, role: "admin" });

    const demoted = await adminCaller.member.setRole({
      id: adult.id,
      role: "adult",
    });

    expect(demoted.role).toBe("adult");
  });

  it("refuses an Adult", async () => {
    const db = await createTestDb();
    const { adminCaller, adultCaller } = await householdWithAdult(db);
    const members = await adminCaller.member.list({});
    const adult = members.find((m) => m.displayName === "Grace");
    if (!adult) throw new Error("adult not found");

    await expect(
      adultCaller.member.setRole({ id: adult.id, role: "admin" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("refuses to demote the last unarchived Admin", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const members = await adminCaller.member.list({});
    const admin = members.find((m) => m.displayName === "Ada");
    if (!admin) throw new Error("admin not found");

    await expect(
      adminCaller.member.setRole({ id: admin.id, role: "adult" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("member.leave", () => {
  it("archives the caller's Member in the active Household and keeps their other Households", async () => {
    const db = await createTestDb();
    const { adultCaller } = await householdWithAdult(db);

    const secondAdmin = await callerFor(db, {
      userId: "second-admin",
      name: "Mae",
    });
    const householdB = await secondAdmin.household.create({
      name: "Hopper",
      timeZone: "America/Los_Angeles",
    });
    const secondAdminInB = await callerFor(db, {
      userId: "second-admin",
      name: "Mae",
      activeHouseholdId: householdB.id,
    });
    const invited = await secondAdminInB.invite.create({ role: "adult" });

    const adultOutsider = await callerFor(db, {
      userId: "adult",
      name: "Grace",
    });
    await adultOutsider.invite.accept({ token: invited.token });

    const left = await adultCaller.member.leave();

    expect(left.archivedAt).not.toBeNull();
    const remaining = await adultOutsider.household.listMine();
    expect(remaining.map((h) => h.id)).toEqual([householdB.id]);
  });

  it("refuses to leave if the caller is the last unarchived Admin", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);

    await expect(adminCaller.member.leave()).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("refuses a Helper", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const invited = await adminCaller.invite.create({ role: "helper" });

    const helperOutsider = await callerFor(db, {
      userId: "helper",
      name: "Hal",
    });
    const household = await helperOutsider.invite.accept({
      token: invited.token,
    });
    const helperCaller = await callerFor(db, {
      userId: "helper",
      name: "Hal",
      activeHouseholdId: household.id,
    });

    await expect(helperCaller.member.leave()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});

describe("member.resetPassword", () => {
  it("lets a User who never set a password sign in with the one an Admin gives them", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const auth = createAuth({
      db,
      secret: "test-secret-test-secret-test-secret",
      signupMode: "open",
      mailer: null,
    });

    const members = await adminCaller.member.list({});
    const grace = members.find((m) => m.userId === "adult");
    if (!grace) throw new Error("Grace's Member row is missing");

    const { temporaryPassword } = await adminCaller.member.resetPassword({
      id: grace.id,
    });

    const signedIn = await auth.api.signInEmail({
      body: { email: "adult@example.com", password: temporaryPassword },
    });
    expect(signedIn.user.email).toBe("adult@example.com");
  });

  it("overwrites a User's existing password", async () => {
    const db = await createTestDb();
    const auth = createAuth({
      db,
      secret: "test-secret-test-secret-test-secret",
      signupMode: "open",
      mailer: null,
    });
    const signUp = await auth.api.signUpEmail({
      body: {
        name: "Grace",
        email: "grace@example.com",
        password: "original-password",
      },
    });

    const adminSetup = await callerFor(db, { userId: "admin", name: "Ada" });
    const household = await adminSetup.household.create({
      name: "Lovelace",
      timeZone: "America/Los_Angeles",
    });
    const adminCaller = await callerFor(db, {
      userId: "admin",
      name: "Ada",
      activeHouseholdId: household.id,
    });
    const grace = await adminCaller.member.create({ displayName: "Grace" });
    await db
      .update(member)
      .set({ userId: signUp.user.id, role: "adult" })
      .where(eq(member.id, grace.id));

    const { temporaryPassword } = await adminCaller.member.resetPassword({
      id: grace.id,
    });

    await expect(
      auth.api.signInEmail({
        body: { email: "grace@example.com", password: "original-password" },
      }),
    ).rejects.toThrow();
    const signedIn = await auth.api.signInEmail({
      body: { email: "grace@example.com", password: temporaryPassword },
    });
    expect(signedIn.user.email).toBe("grace@example.com");
  });

  it("refuses an Adult", async () => {
    const db = await createTestDb();
    const { adminCaller, adultCaller } = await householdWithAdult(db);
    const members = await adminCaller.member.list({});
    const grace = members.find((m) => m.userId === "adult");
    if (!grace) throw new Error("Grace's Member row is missing");

    await expect(
      adultCaller.member.resetPassword({ id: grace.id }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("fails for a Member with no login", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const kid = await adminCaller.member.create({ displayName: "Charlie" });

    await expect(
      adminCaller.member.resetPassword({ id: kid.id }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
