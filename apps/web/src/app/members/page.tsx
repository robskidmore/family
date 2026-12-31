import { roleLabel } from "~/lib/role-label";
import { smtpEnabled } from "~/server/mailer";
import { AddMemberForm } from "./add-member-form";
import { requireHouseholdMembership } from "./household-membership";
import { HouseholdSettingsForm } from "./household-settings-form";
import { InvitesPanel } from "./invites-panel";
import { MemberActions } from "./member-actions";
import { RoleSelect } from "./role-select";

export default async function MembersPage() {
  const { household, members, isAdmin } = await requireHouseholdMembership();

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
              {member.role && (
                <span className="text-muted-foreground text-xs">
                  {roleLabel(member.role)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {isAdmin && member.role && (
                <RoleSelect
                  memberId={member.id}
                  displayName={member.displayName}
                  role={member.role}
                />
              )}
              {isAdmin && <MemberActions member={member} />}
            </div>
          </li>
        ))}
      </ul>

      {isAdmin && <AddMemberForm />}
      {isAdmin && (
        <InvitesPanel
          smtpEnabled={smtpEnabled}
          claimCandidates={members
            .filter((member) => !member.userId)
            .map((member) => ({
              id: member.id,
              displayName: member.displayName,
            }))}
        />
      )}
      {isAdmin && <HouseholdSettingsForm household={household} />}
    </main>
  );
}
