import type { TRPCQueryOptions } from "@trpc/tanstack-react-query";
import { cache } from "react";
import { cookies, headers as nextHeaders } from "next/headers";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";

import type { AppRouter } from "@family/api";
import { appRouter, createCallerFactory, createTRPCContext } from "@family/api";

import { env } from "~/env";
import { ACTIVE_HOUSEHOLD_COOKIE } from "~/lib/household-cookie";
import { getSession } from "~/server/auth";
import { db } from "~/server/db";
import { mailer } from "~/server/mailer";
import { createQueryClient } from "./query-client";

/**
 * This wraps the `createTRPCContext` helper and provides the required context for the tRPC API when
 * handling a tRPC call from a React Server Component.
 */
const createContext = cache(async () => {
  const [authSession, cookieStore, requestHeaders] = await Promise.all([
    getSession(),
    cookies(),
    nextHeaders(),
  ]);

  return createTRPCContext({
    db,
    session: authSession ? { user: authSession.user } : null,
    activeHouseholdId: cookieStore.get(ACTIVE_HOUSEHOLD_COOKIE)?.value ?? null,
    mailer,
    baseUrl: env.BETTER_AUTH_URL ?? `https://${requestHeaders.get("host")}`,
  });
});

/** A direct caller for Server Components that just need the data, with no React Query cache. */
export const createCaller = cache(async () =>
  createCallerFactory(appRouter)(await createContext()),
);

const getQueryClient = cache(createQueryClient);

export const trpc = createTRPCOptionsProxy<AppRouter>({
  router: appRouter,
  ctx: createContext,
  queryClient: getQueryClient,
});

export function HydrateClient(props: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      {props.children}
    </HydrationBoundary>
  );
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function prefetch<T extends ReturnType<TRPCQueryOptions<any>>>(
  queryOptions: T,
) {
  const queryClient = getQueryClient();
  if (queryOptions.queryKey[1]?.type === "infinite") {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any
    void queryClient.prefetchInfiniteQuery(queryOptions as any);
  } else {
    void queryClient.prefetchQuery(queryOptions);
  }
}
