import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { z, ZodError } from "zod/v4";

import type { Mailer } from "@family/auth";
import type { Database } from "@family/db";
import { and, eq, isNull } from "@family/db";
import { member } from "@family/db/schema";

/** The signed-in User, as far as the API needs to know. */
export interface AuthSession {
  user: {
    id: string;
    name: string;
    email: string;
  };
}

/**
 * Request context for every procedure. The web app builds it per request
 * from the Better Auth session and the `x-household-id` header; tests build
 * it directly around a PGlite database and a fake session.
 */
export function createTRPCContext(opts: {
  db: Database;
  session: AuthSession | null;
  activeHouseholdId: string | null;
  /** Lets a router email something, such as an invite. Null when SMTP isn't configured. */
  mailer: Mailer | null;
  /** The instance's own origin, for building links in emails. */
  baseUrl: string;
}) {
  return {
    db: opts.db,
    session: opts.session,
    activeHouseholdId: opts.activeHouseholdId,
    mailer: opts.mailer,
    baseUrl: opts.baseUrl,
  };
}

const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter: ({ shape, error }) => ({
    ...shape,
    data: {
      ...shape.data,
      zodError:
        error.cause instanceof ZodError
          ? z.flattenError(error.cause as ZodError<Record<string, unknown>>)
          : null,
    },
  }),
});

export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
export const publicProcedure = t.procedure;

/** Requires a signed-in User. */
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({ ctx: { ...ctx, session: ctx.session } });
});

/**
 * The Household a User works in when the client names none, which is every
 * request until they sign in and the browser stores one. Their oldest
 * unarchived Member's Household, the same one the home page shows first.
 */
async function defaultHouseholdId(db: Database, userId: string) {
  const [row] = await db
    .select({ householdId: member.householdId })
    .from(member)
    .where(and(eq(member.userId, userId), isNull(member.archivedAt)))
    .orderBy(member.createdAt)
    .limit(1);
  return row?.householdId ?? null;
}

/**
 * Requires the active Household to carry an unarchived Member for the
 * signed-in User, and attaches that Member and Household ID to the context.
 */
export const householdProcedure = protectedProcedure.use(
  async ({ ctx, next }) => {
    const activeHouseholdId =
      ctx.activeHouseholdId ??
      (await defaultHouseholdId(ctx.db, ctx.session.user.id));

    if (!activeHouseholdId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "You have no Household to work in",
      });
    }

    const [householdMember] = await ctx.db
      .select()
      .from(member)
      .where(
        and(
          eq(member.householdId, activeHouseholdId),
          eq(member.userId, ctx.session.user.id),
          isNull(member.archivedAt),
        ),
      )
      .limit(1);

    if (!householdMember) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You have no Member in that Household",
      });
    }

    return next({
      ctx: {
        ...ctx,
        householdId: activeHouseholdId,
        member: householdMember,
      },
    });
  },
);

/** Requires the signed-in User's Member in the active Household to be an Adult or its Admin. */
export const householdAdultProcedure = householdProcedure.use(
  ({ ctx, next }) => {
    if (ctx.member.role !== "admin" && ctx.member.role !== "adult") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only an Adult or Admin can do that",
      });
    }
    return next({ ctx });
  },
);

/** Requires the signed-in User's Member in the active Household to be its Admin. */
export const householdAdminProcedure = householdProcedure.use(
  ({ ctx, next }) => {
    if (ctx.member.role !== "admin") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only an Admin can do that",
      });
    }
    return next({ ctx });
  },
);
