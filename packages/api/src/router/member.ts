import { TRPCError } from "@trpc/server";
import { z } from "zod/v4";

import { and, eq, isNotNull, isNull } from "@family/db";
import { member } from "@family/db/schema";

import {
  createTRPCRouter,
  householdAdminProcedure,
  householdProcedure,
} from "../trpc";

const listInput = z.object({
  archived: z.boolean().optional().default(false),
});

const createInput = z.object({
  displayName: z.string().trim().min(1).max(100),
  color: z.string().trim().min(1).max(30).optional(),
});

const updateInput = z.object({
  id: z.string(),
  displayName: z.string().trim().min(1).max(100).optional(),
  color: z.string().trim().min(1).max(30).optional(),
});

const idInput = z.object({ id: z.string() });

export const memberRouter = createTRPCRouter({
  /** Every Member of the active Household, unarchived by default. */
  list: householdProcedure.input(listInput).query(({ ctx, input }) =>
    ctx.db
      .select()
      .from(member)
      .where(
        and(
          eq(member.householdId, ctx.householdId),
          input.archived
            ? isNotNull(member.archivedAt)
            : isNull(member.archivedAt),
        ),
      ),
  ),

  /** Adds a Member with no User, such as a young kid. Admin only. */
  create: householdAdminProcedure
    .input(createInput)
    .mutation(async ({ ctx, input }) => {
      const [created] = await ctx.db
        .insert(member)
        .values({
          householdId: ctx.householdId,
          displayName: input.displayName,
          color: input.color,
        })
        .returning();
      if (!created) throw new Error("Member insert returned no row");
      return created;
    }),

  /** Renames a Member or changes its color. Admin only. */
  update: householdAdminProcedure
    .input(updateInput)
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(member)
        .set({
          ...(input.displayName !== undefined
            ? { displayName: input.displayName }
            : {}),
          ...(input.color !== undefined ? { color: input.color } : {}),
        })
        .where(
          and(eq(member.id, input.id), eq(member.householdId, ctx.householdId)),
        )
        .returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND" });
      return updated;
    }),

  /** Leaves the Member's past records in place but hides them from the default list. Admin only. */
  archive: householdAdminProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      const [archived] = await ctx.db
        .update(member)
        .set({ archivedAt: new Date() })
        .where(
          and(eq(member.id, input.id), eq(member.householdId, ctx.householdId)),
        )
        .returning();
      if (!archived) throw new TRPCError({ code: "NOT_FOUND" });
      return archived;
    }),

  /** Undoes an archive. Admin only. */
  restore: householdAdminProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      const [restored] = await ctx.db
        .update(member)
        .set({ archivedAt: null })
        .where(
          and(eq(member.id, input.id), eq(member.householdId, ctx.householdId)),
        )
        .returning();
      if (!restored) throw new TRPCError({ code: "NOT_FOUND" });
      return restored;
    }),
});
