import { TRPCError } from "@trpc/server";
import { z } from "zod/v4";

import {
  generateTemporaryPassword,
  hashCredentialPassword,
} from "@family/auth";
import { and, eq, isNotNull, isNull } from "@family/db";
import { account, member } from "@family/db/schema";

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

  /**
   * Sets a fresh password for a Member's User, so an Admin can hand it out
   * without SMTP. Admin only, and only for a Member of the active Household.
   */
  resetPassword: householdAdminProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      const [target] = await ctx.db
        .select({ userId: member.userId })
        .from(member)
        .where(
          and(eq(member.id, input.id), eq(member.householdId, ctx.householdId)),
        )
        .limit(1);
      if (!target) throw new TRPCError({ code: "NOT_FOUND" });
      if (!target.userId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This Member has no login",
        });
      }

      const temporaryPassword = generateTemporaryPassword();
      const passwordHash = await hashCredentialPassword(temporaryPassword);

      const [existingAccount] = await ctx.db
        .select({ id: account.id })
        .from(account)
        .where(
          and(
            eq(account.userId, target.userId),
            eq(account.providerId, "credential"),
          ),
        )
        .limit(1);

      if (existingAccount) {
        await ctx.db
          .update(account)
          .set({ password: passwordHash })
          .where(eq(account.id, existingAccount.id));
      } else {
        await ctx.db.insert(account).values({
          id: crypto.randomUUID(),
          userId: target.userId,
          accountId: target.userId,
          providerId: "credential",
          password: passwordHash,
        });
      }

      return { temporaryPassword };
    }),
});
