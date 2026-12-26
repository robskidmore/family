import { householdRouter } from "./router/household";
import { memberRouter } from "./router/member";
import { createTRPCRouter } from "./trpc";

export const appRouter = createTRPCRouter({
  household: householdRouter,
  member: memberRouter,
});

export type AppRouter = typeof appRouter;
