import { householdRouter } from "./router/household";
import { inviteRouter } from "./router/invite";
import { memberRouter } from "./router/member";
import { createTRPCRouter } from "./trpc";

export const appRouter = createTRPCRouter({
  household: householdRouter,
  invite: inviteRouter,
  member: memberRouter,
});

export type AppRouter = typeof appRouter;
