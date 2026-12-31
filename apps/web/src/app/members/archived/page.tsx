import { requireHouseholdMembership } from "../household-membership";
import { RestoreMemberButton } from "./restore-member-button";

export default async function ArchivedMembersPage() {
  const { caller, isAdmin } = await requireHouseholdMembership();

  const archivedMembers = await caller.member.list({ archived: true });

  return (
    <main className="container flex min-h-screen max-w-2xl flex-col gap-8 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Archived Members</h1>
        <a href="/members" className="text-muted-foreground text-sm underline">
          Back to Members
        </a>
      </div>

      {archivedMembers.length === 0 ? (
        <p className="text-muted-foreground">No Archived Members.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {archivedMembers.map((member) => (
            <li
              key={member.id}
              className="flex items-center justify-between gap-3 rounded-md border p-3"
            >
              <span>{member.displayName}</span>
              {isAdmin && <RestoreMemberButton memberId={member.id} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
