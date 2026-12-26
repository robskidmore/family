import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";

import type { Database } from "@family/db/client";
import { findValidInvite, hasAnyUser } from "@family/db";
import * as schema from "@family/db/schema";

/**
 * `invite`: sign-up works only for the instance's first User. `open`: anyone
 * can sign up. See ADR 0003 and the Spec's SIGNUP_MODE story.
 */
export type SignupMode = "invite" | "open";

export function createAuth(opts: {
  db: Database;
  secret: string;
  baseURL?: string;
  signupMode: SignupMode;
}) {
  return betterAuth({
    secret: opts.secret,
    baseURL: opts.baseURL,
    database: drizzleAdapter(opts.db, { provider: "pg", schema }),
    emailAndPassword: { enabled: true },
    plugins: [passkey({ rpName: "Family" })],
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") return;
        if (opts.signupMode === "open") return;
        if (!(await hasAnyUser(opts.db))) return;

        const inviteToken = (ctx.body as { inviteToken?: unknown }).inviteToken;
        const invite =
          typeof inviteToken === "string"
            ? await findValidInvite(opts.db, inviteToken)
            : undefined;
        if (!invite) {
          throw new APIError("FORBIDDEN", {
            message: "This instance needs an invite to sign up.",
          });
        }
      }),
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
