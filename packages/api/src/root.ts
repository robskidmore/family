import { householdRouter } from "./router/household";
import { createTRPCRouter } from "./trpc";

export const appRouter = createTRPCRouter({
  household: householdRouter,
});

export type AppRouter = typeof appRouter;
