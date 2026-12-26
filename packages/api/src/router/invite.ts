import { TRPCError } from "@trpc/server";
import { z } from "zod/v4";

import {
  and,
  eq,
  findValidInvite,
  generateInviteToken,
  gt,
  hashInviteToken,
  INVITE_EXPIRY_MS,
  isNull,
} from "@family/db";
import { household, invite, member, memberRoles } from "@family/db/schema";

import {
  createTRPCRouter,
  householdAdminProcedure,
  householdAdultProcedure,
  protectedProcedure,
  publicProcedure,
} from "../trpc";

const createInput = z.object({
  role: z.enum(memberRoles),
  email: z.string().trim().email().optional(),
  claimMemberId: z.string().optional(),
});
const idInput = z.object({ id: z.string() });
const tokenInput = z.object({ token: z.string().min(1) });

export const inviteRouter = createTRPCRouter({
  /**
   * Creates an invite for the active Household and returns its one-time
   * token. Adult or Admin. Emails the link instead of just returning it when
   * `email` is given, which needs SMTP configured.
   */
  create: householdAdultProcedure
    .input(createInput)
    .mutation(async ({ ctx, input }) => {
      if (input.email && !ctx.mailer) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This instance has no email configured",
        });
      }

      if (input.claimMemberId) {
        const [claimable] = await ctx.db
          .select({ id: member.id })
          .from(member)
          .where(
            and(
              eq(member.id, input.claimMemberId),
              eq(member.householdId, ctx.householdId),
              isNull(member.userId),
              isNull(member.archivedAt),
            ),
          )
          .limit(1);
        if (!claimable) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Only a Member with no User can be Claimed",
          });
        }
      }

      const token = generateInviteToken();
      const [created] = await ctx.db
        .insert(invite)
        .values({
          householdId: ctx.householdId,
          role: input.role,
          claimMemberId: input.claimMemberId,
          tokenHash: hashInviteToken(token),
          createdByUserId: ctx.session.user.id,
          expiresAt: new Date(Date.now() + INVITE_EXPIRY_MS),
        })
        .returning();
      if (!created) throw new Error("Invite insert returned no row");

      if (input.email && ctx.mailer) {
        const [joining] = await ctx.db
          .select({ name: household.name })
          .from(household)
          .where(eq(household.id, ctx.householdId))
          .limit(1);
        await ctx.mailer.sendMail({
          to: input.email,
          subject: `You're invited to join ${joining?.name ?? "a Household"} on Family`,
          text: `Open this link to accept: ${ctx.baseUrl}/invite/${token}`,
        });
      }

      return {
        id: created.id,
        role: created.role,
        token,
        expiresAt: created.expiresAt,
        emailedTo: input.email,
      };
    }),

  /** Invites not yet used or revoked, for the active Household. Admin only. */
  listPending: householdAdminProcedure.query(({ ctx }) =>
    ctx.db
      .select({
        id: invite.id,
        role: invite.role,
        expiresAt: invite.expiresAt,
        createdAt: invite.createdAt,
      })
      .from(invite)
      .where(
        and(
          eq(invite.householdId, ctx.householdId),
          isNull(invite.usedAt),
          isNull(invite.revokedAt),
        ),
      ),
  ),

  /** Cancels a pending invite so its link stops working. Admin only. */
  revoke: householdAdminProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      const [revoked] = await ctx.db
        .update(invite)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(invite.id, input.id),
            eq(invite.householdId, ctx.householdId),
            isNull(invite.usedAt),
            isNull(invite.revokedAt),
          ),
        )
        .returning();
      if (!revoked) throw new TRPCError({ code: "NOT_FOUND" });
      return revoked;
    }),

  /** The Household name and role a token grants, for a visitor deciding whether to accept. */
  preview: publicProcedure.input(tokenInput).query(async ({ ctx, input }) => {
    const found = await findValidInvite(ctx.db, input.token);
    if (!found) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "This invite link is no longer valid",
      });
    }

    const [joining] = await ctx.db
      .select({ name: household.name })
      .from(household)
      .where(eq(household.id, found.householdId))
      .limit(1);
    if (!joining) throw new Error("Household missing for invite");

    return { householdName: joining.name, role: found.role };
  }),

  /** Redeems a token, seating the signed-in User as a Member with the invited role. */
  accept: protectedProcedure.input(tokenInput).mutation(({ ctx, input }) =>
    ctx.db.transaction(async (tx) => {
      const now = new Date();
      const [claimed] = await tx
        .update(invite)
        .set({ usedAt: now })
        .where(
          and(
            eq(invite.tokenHash, hashInviteToken(input.token)),
            isNull(invite.usedAt),
            isNull(invite.revokedAt),
            gt(invite.expiresAt, now),
          ),
        )
        .returning();
      if (!claimed) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This invite link is no longer valid",
        });
      }

      const [existing] = await tx
        .select({ id: member.id })
        .from(member)
        .where(
          and(
            eq(member.householdId, claimed.householdId),
            eq(member.userId, ctx.session.user.id),
            isNull(member.archivedAt),
          ),
        )
        .limit(1);
      if (existing) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You already have a Member in that Household",
        });
      }

      if (claimed.claimMemberId) {
        const [claimableMember] = await tx
          .select({ id: member.id })
          .from(member)
          .where(
            and(
              eq(member.id, claimed.claimMemberId),
              eq(member.householdId, claimed.householdId),
              isNull(member.userId),
              isNull(member.archivedAt),
            ),
          )
          .limit(1);
        if (!claimableMember) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "This Member has already been claimed or archived",
          });
        }

        await tx
          .update(member)
          .set({ userId: ctx.session.user.id, role: claimed.role })
          .where(eq(member.id, claimableMember.id));
      } else {
        await tx.insert(member).values({
          householdId: claimed.householdId,
          userId: ctx.session.user.id,
          displayName: ctx.session.user.name,
          role: claimed.role,
        });
      }

      const [joined] = await tx
        .select()
        .from(household)
        .where(eq(household.id, claimed.householdId))
        .limit(1);
      if (!joined) throw new Error("Household missing for invite");
      return joined;
    }),
  ),
});
