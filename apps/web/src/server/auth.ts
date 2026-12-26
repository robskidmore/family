import { createAuth } from "@family/auth";

import { env } from "~/env";
import { db } from "~/server/db";

export const auth = createAuth({
  db,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  signupMode: env.SIGNUP_MODE,
});
