import { TRPCError } from "@trpc/server";
import { z } from "zod/v4";

import { and, eq, isNull } from "@family/db";
import { household, member } from "@family/db/schema";

import {
  createTRPCRouter,
  householdAdminProcedure,
  householdProcedure,
  protectedProcedure,
} from "../trpc";

const ianaTimeZones = new Set(Intl.supportedValuesOf("timeZone"));

const createInput = z.object({
  name: z.string().trim().min(1).max(100),
  timeZone: z
    .string()
    .refine(
      (value) => ianaTimeZones.has(value),
      "Must be an IANA time zone name",
    ),
});

export const householdRouter = createTRPCRouter({
  /** Creates a Household and makes the signed-in User its Admin. */
  create: protectedProcedure.input(createInput).mutation(({ ctx, input }) =>
    ctx.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(household)
        .values({ name: input.name, timeZone: input.timeZone })
        .returning();
      if (!created) throw new Error("Household insert returned no row");

      await tx.insert(member).values({
        householdId: created.id,
        userId: ctx.session.user.id,
        displayName: ctx.session.user.name,
        role: "admin",
      });

      return created;
    }),
  ),

  /** The active Household, once the User's membership in it is confirmed. */
  get: householdProcedure.query(async ({ ctx }) => {
    const [found] = await ctx.db
      .select()
      .from(household)
      .where(eq(household.id, ctx.householdId))
      .limit(1);
    if (!found) throw new TRPCError({ code: "NOT_FOUND" });
    return found;
  }),

  /** Renames the active Household or changes its time zone. Admin only. */
  update: householdAdminProcedure
    .input(createInput)
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(household)
        .set({ name: input.name, timeZone: input.timeZone })
        .where(eq(household.id, ctx.householdId))
        .returning();
      if (!updated) throw new Error("Household update returned no row");
      return updated;
    }),

  /** Every Household the signed-in User has an unarchived Member in. */
  listMine: protectedProcedure.query(({ ctx }) =>
    ctx.db
      .select({
        id: household.id,
        name: household.name,
        timeZone: household.timeZone,
        createdAt: household.createdAt,
      })
      .from(household)
      .innerJoin(member, eq(member.householdId, household.id))
      .where(
        and(eq(member.userId, ctx.session.user.id), isNull(member.archivedAt)),
      )
      // Oldest membership first, so the Household the client shows first is the
      // one the API falls back to when no active Household is sent.
      .orderBy(member.createdAt),
  ),
});
