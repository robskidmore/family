import type { NextRequest } from "next/server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";

import { appRouter, createTRPCContext } from "@family/api";

import { env } from "~/env";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { mailer } from "~/server/mailer";

const handler = async (req: NextRequest) => {
  const authSession = await auth.api.getSession({ headers: req.headers });

  return fetchRequestHandler({
    endpoint: "/api/trpc",
    router: appRouter,
    req,
    createContext: () =>
      createTRPCContext({
        db,
        session: authSession ? { user: authSession.user } : null,
        activeHouseholdId: req.headers.get("x-household-id"),
        mailer,
        baseUrl: env.BETTER_AUTH_URL ?? new URL(req.url).origin,
      }),
    onError({ error, path }) {
      console.error(`tRPC error on '${path}'`, error);
    },
  });
};

export { handler as GET, handler as POST };
