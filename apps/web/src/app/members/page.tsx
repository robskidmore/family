import { redirect } from "next/navigation";

import { getSession } from "~/server/auth";
import { createCaller } from "~/trpc/server";
import { AddMemberForm } from "./add-member-form";
import { HouseholdSettingsForm } from "./household-settings-form";
import { MemberActions } from "./member-actions";

export default async function MembersPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const caller = await createCaller();
  const [household] = await caller.household.listMine();
  if (!household) redirect("/setup");

  const members = await caller.member.list({});
  const me = members.find((member) => member.userId === session.user.id);
  const isAdmin = me?.role === "admin";

  return (
    <main className="container flex min-h-screen max-w-2xl flex-col gap-8 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Members</h1>
        <a
          href="/members/archived"
          className="text-muted-foreground text-sm underline"
        >
          Archived Members
        </a>
      </div>

      <ul className="flex flex-col gap-3">
        {members.map((member) => (
          <li
            key={member.id}
            className="flex items-center justify-between gap-3 rounded-md border p-3"
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden
                className="size-4 rounded-full border"
                style={{ backgroundColor: member.color ?? "transparent" }}
              />
              <span>{member.displayName}</span>
            </div>
            {isAdmin && <MemberActions member={member} />}
          </li>
        ))}
      </ul>

      {isAdmin && <AddMemberForm />}
      {isAdmin && <HouseholdSettingsForm household={household} />}
    </main>
  );
}
