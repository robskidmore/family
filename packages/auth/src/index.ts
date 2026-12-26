import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { magicLink } from "better-auth/plugins";

import type { Database } from "@family/db/client";
import { findValidInvite, hasAnyUser } from "@family/db";
import * as schema from "@family/db/schema";

import type { Mailer } from "./mailer";

export type { Mailer } from "./mailer";
export { createSmtpMailer, createTestMailer } from "./mailer";
export { generateTemporaryPassword, hashCredentialPassword } from "./password";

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
  /** Password reset by email and magic-link sign-in both need this. */
  mailer: Mailer | null;
  /**
   * Better Auth's per-IP rate limit on sign-in and sign-up, on by default.
   * An instance behind a reverse proxy sees that proxy's IP for everyone in
   * the Household, so a self-hoster can turn it off there. The e2e suite
   * turns it off too, because it drives the app faster than a person can.
   */
  rateLimit?: boolean;
}) {
  const mailer = opts.mailer;

  return betterAuth({
    secret: opts.secret,
    baseURL: opts.baseURL,
    ...(opts.rateLimit === false && { rateLimit: { enabled: false } }),
    database: drizzleAdapter(opts.db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      ...(mailer && {
        sendResetPassword: async ({ user, url }) => {
          await mailer.sendMail({
            to: user.email,
            subject: "Reset your Family password",
            text: `Open this link to choose a new password: ${url}`,
          });
        },
      }),
    },
    plugins: [
      passkey({ rpName: "Family" }),
      ...(mailer
        ? [
            magicLink({
              // SIGNUP_MODE is enforced on /sign-up/email below; a magic link
              // must not become a second, unchecked way to create a User.
              disableSignUp: true,
              sendMagicLink: async ({ email, url }) => {
                await mailer.sendMail({
                  to: email,
                  subject: "Your Family sign-in link",
                  text: `Open this link to sign in: ${url}`,
                });
              },
            }),
          ]
        : []),
    ],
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
