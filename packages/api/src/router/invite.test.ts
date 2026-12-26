import { describe, expect, it } from "vitest";

import { createTestMailer } from "@family/auth";
import { eq } from "@family/db";
import { invite } from "@family/db/schema";
import { createTestDb } from "@family/db/testing";

import { callerFor, householdWithAdult } from "./test-helpers";

describe("invite.create", () => {
  it("lets an Admin create an invite and returns a usable token", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);

    const created = await adminCaller.invite.create({ role: "adult" });

    expect(created.role).toBe("adult");
    expect(created.token.length).toBeGreaterThan(0);
  });

  it("lets an Adult create an invite", async () => {
    const db = await createTestDb();
    const { adultCaller } = await householdWithAdult(db);

    const created = await adultCaller.invite.create({ role: "helper" });

    expect(created.role).toBe("helper");
  });

  it("emails the invite link when SMTP is configured", async () => {
    const db = await createTestDb();
    const { household } = await householdWithAdult(db);
    const { mailer, sent } = createTestMailer();
    const adminWithMail = await callerFor(db, {
      userId: "admin",
      name: "Ada",
      activeHouseholdId: household.id,
      mailer,
    });

    const created = await adminWithMail.invite.create({
      role: "adult",
      email: "zoe@example.com",
    });

    expect(created.emailedTo).toBe("zoe@example.com");
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: "zoe@example.com" });
    expect(sent[0]?.text).toContain(`/invite/${created.token}`);
  });

  it("refuses to email an invite when SMTP isn't configured", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);

    await expect(
      adminCaller.invite.create({ role: "adult", email: "zoe@example.com" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("invite.listPending", () => {
  it("lists invites that have not been used or revoked", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    await adminCaller.invite.create({ role: "adult" });

    const pending = await adminCaller.invite.listPending();

    expect(pending).toHaveLength(1);
    expect(pending[0]).not.toHaveProperty("tokenHash");
  });

  it("refuses an Adult", async () => {
    const db = await createTestDb();
    const { adultCaller } = await householdWithAdult(db);

    await expect(adultCaller.invite.listPending()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});

describe("invite.revoke", () => {
  it("lets an Admin revoke a pending invite", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const created = await adminCaller.invite.create({ role: "adult" });

    await adminCaller.invite.revoke({ id: created.id });

    expect(await adminCaller.invite.listPending()).toHaveLength(0);
  });

  it("refuses an Adult", async () => {
    const db = await createTestDb();
    const { adminCaller, adultCaller } = await householdWithAdult(db);
    const created = await adminCaller.invite.create({ role: "adult" });

    await expect(
      adultCaller.invite.revoke({ id: created.id }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("invite.preview", () => {
  it("shows the Household name and role for a valid token", async () => {
    const db = await createTestDb();
    const { adminCaller, household } = await householdWithAdult(db);
    const created = await adminCaller.invite.create({ role: "adult" });

    const outsider = await callerFor(db, { userId: "outsider", name: "Zoe" });
    const preview = await outsider.invite.preview({ token: created.token });

    expect(preview).toEqual({ householdName: household.name, role: "adult" });
  });

  it("rejects a token that was never issued", async () => {
    const db = await createTestDb();
    const outsider = await callerFor(db, { userId: "outsider", name: "Zoe" });

    await expect(
      outsider.invite.preview({ token: "not-a-real-token" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("invite.accept", () => {
  it("grants the invited role and joins the Household", async () => {
    const db = await createTestDb();
    const { adminCaller, household } = await householdWithAdult(db);
    const created = await adminCaller.invite.create({ role: "helper" });

    const newUser = await callerFor(db, { userId: "new-user", name: "Zoe" });
    const joined = await newUser.invite.accept({ token: created.token });

    expect(joined.id).toBe(household.id);

    const asMember = await callerFor(db, {
      userId: "new-user",
      name: "Zoe",
      activeHouseholdId: household.id,
    });
    const members = await asMember.member.list({});
    expect(members.find((m) => m.userId === "new-user")?.role).toBe("helper");
  });

  it("fails once the link has already been used", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const created = await adminCaller.invite.create({ role: "adult" });

    const firstUser = await callerFor(db, { userId: "u2", name: "Zoe" });
    await firstUser.invite.accept({ token: created.token });

    const secondUser = await callerFor(db, { userId: "u3", name: "Mae" });
    await expect(
      secondUser.invite.accept({ token: created.token }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("fails once the invite has been revoked", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const created = await adminCaller.invite.create({ role: "adult" });
    await adminCaller.invite.revoke({ id: created.id });

    const newUser = await callerFor(db, { userId: "u2", name: "Zoe" });
    await expect(
      newUser.invite.accept({ token: created.token }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("fails once the invite has expired", async () => {
    const db = await createTestDb();
    const { adminCaller } = await householdWithAdult(db);
    const created = await adminCaller.invite.create({ role: "adult" });
    await db
      .update(invite)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(invite.id, created.id));

    const newUser = await callerFor(db, { userId: "u2", name: "Zoe" });
    await expect(
      newUser.invite.accept({ token: created.token }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("fails when the User already has an unarchived Member in that Household", async () => {
    const db = await createTestDb();
    const { adminCaller, household } = await householdWithAdult(db);
    const created = await adminCaller.invite.create({ role: "adult" });

    const admin = await callerFor(db, {
      userId: "admin",
      name: "Ada",
      activeHouseholdId: household.id,
    });
    await expect(
      admin.invite.accept({ token: created.token }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
