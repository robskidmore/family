import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ACTIVE_HOUSEHOLD_COOKIE } from "~/lib/household-cookie";
import { getSession } from "~/server/auth";
import { createCaller } from "~/trpc/server";
import { LeaveHouseholdButton } from "./leave-household-button";
import { PasskeyManager } from "./passkey-manager";

export default async function AccountPage() {
  const session = await getSession();

  if (!session) {
    redirect("/sign-in");
  }

  const caller = await createCaller();
  const households = await caller.household.listMine();
  const cookieStore = await cookies();
  const activeId = cookieStore.get(ACTIVE_HOUSEHOLD_COOKIE)?.value;
  const household = households.find((candidate) => candidate.id === activeId);

  const members = household ? await caller.member.list({}) : [];
  const me = members.find((member) => member.userId === session.user.id);
  const canLeave = household && me && me.role !== "helper";

  return (
    <main className="container flex min-h-screen max-w-sm flex-col justify-center gap-6">
      <div>
        <h1 className="text-2xl font-bold">Account</h1>
        <p className="text-muted-foreground">{session.user.email}</p>
      </div>
      <PasskeyManager />
      {canLeave && <LeaveHouseholdButton householdName={household.name} />}
      <Link href="/">Back home</Link>
    </main>
  );
}
