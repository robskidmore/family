import { cache } from "react";
import { headers } from "next/headers";

import { createAuth } from "@family/auth";

import { env } from "~/env";
import { db } from "~/server/db";
import { mailer } from "~/server/mailer";

export const auth = createAuth({
  db,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  signupMode: env.SIGNUP_MODE,
  rateLimit: env.AUTH_RATE_LIMIT !== "off",
  mailer,
});

/** The current request's session, fetched once per request regardless of how many callers ask. */
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);
