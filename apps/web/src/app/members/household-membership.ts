import { redirect } from "next/navigation";

import { getSession } from "~/server/auth";
import { createCaller } from "~/trpc/server";

/**
 * Redirects out when there is no signed-in User or no active Household, and
 * otherwise returns the tRPC caller, the active Household, its unarchived
 * Members, and whether the signed-in User is its Admin.
 */
export async function requireHouseholdMembership() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const caller = await createCaller();
  const [household] = await caller.household.listMine();
  if (!household) redirect("/setup");

  const members = await caller.member.list({});
  const me = members.find((member) => member.userId === session.user.id);
  const isAdmin = me?.role === "admin";

  return { caller, household, members, isAdmin };
}
