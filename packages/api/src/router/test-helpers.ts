import type { Mailer } from "@family/auth";
import type { Database } from "@family/db/client";
import { member, user } from "@family/db/schema";

import { appRouter } from "../root";
import { createCallerFactory, createTRPCContext } from "../trpc";

const createCaller = createCallerFactory(appRouter);

/** Fakes a signed-in User: a session, backed by a real User row for the FK. */
export async function callerFor(
  db: Database,
  opts: {
    userId: string;
    name: string;
    activeHouseholdId?: string;
    mailer?: Mailer | null;
  },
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
      mailer: opts.mailer ?? null,
      baseUrl: "https://family.example.com",
    }),
  );
}

/**
 * A Household with an Admin (its creator) and an Adult, both seated with it
 * active, for tests that check an Admin-only call is refused for an Adult.
 */
export async function householdWithAdult(db: Database) {
  const adminSetup = await callerFor(db, { userId: "admin", name: "Ada" });
  const household = await adminSetup.household.create({
    name: "Lovelace",
    timeZone: "America/Los_Angeles",
  });

  await db.insert(user).values({
    id: "adult",
    name: "Grace",
    email: "adult@example.com",
  });
  await db.insert(member).values({
    householdId: household.id,
    userId: "adult",
    displayName: "Grace",
    role: "adult",
  });

  const adminCaller = await callerFor(db, {
    userId: "admin",
    name: "Ada",
    activeHouseholdId: household.id,
  });
  const adultCaller = await callerFor(db, {
    userId: "adult",
    name: "Grace",
    activeHouseholdId: household.id,
  });

  return { household, adminCaller, adultCaller };
}
