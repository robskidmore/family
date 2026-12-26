"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";

import { Button } from "@family/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
} from "@family/ui/field";
import { Input } from "@family/ui/input";

import { roleLabel } from "~/lib/role-label";
import { useTRPC } from "~/trpc/react";

const inviteRoles = ["adult", "admin", "helper"] as const;

export function InvitesPanel(props: {
  smtpEnabled: boolean;
  claimCandidates: { id: string; displayName: string }[];
}) {
  const trpc = useTRPC();
  const [role, setRole] = useState<(typeof inviteRoles)[number]>("adult");
  const [email, setEmail] = useState("");
  const [claimMemberId, setClaimMemberId] = useState("");
  const [inviteLink, setInviteLink] = useState<string>();
  const [emailedTo, setEmailedTo] = useState<string>();

  const pendingInvites = useQuery(trpc.invite.listPending.queryOptions());

  const createInvite = useMutation(
    trpc.invite.create.mutationOptions({
      onSuccess: (created) => {
        setInviteLink(`${window.location.origin}/invite/${created.token}`);
        setEmailedTo(created.emailedTo);
        setEmail("");
        setClaimMemberId("");
        void pendingInvites.refetch();
      },
    }),
  );

  const revokeInvite = useMutation(
    trpc.invite.revoke.mutationOptions({
      onSuccess: () => void pendingInvites.refetch(),
    }),
  );

  return (
    <FieldGroup>
      <FieldLegend variant="label">Invite someone</FieldLegend>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          createInvite.mutate({
            role,
            ...(props.smtpEnabled && email ? { email } : {}),
            ...(claimMemberId ? { claimMemberId } : {}),
          });
        }}
      >
        <FieldGroup>
          <Field orientation="responsive">
            <FieldLabel htmlFor="invite-role">Role</FieldLabel>
            <select
              id="invite-role"
              className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm"
              value={role}
              onChange={(event) =>
                setRole(event.target.value as (typeof inviteRoles)[number])
              }
            >
              {inviteRoles.map((option) => (
                <option key={option} value={option}>
                  {roleLabel(option)}
                </option>
              ))}
            </select>
          </Field>
          {props.claimCandidates.length > 0 && (
            <Field orientation="responsive">
              <FieldLabel htmlFor="invite-claim-member">
                Member to Claim
              </FieldLabel>
              <select
                id="invite-claim-member"
                className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                value={claimMemberId}
                onChange={(event) => setClaimMemberId(event.target.value)}
              >
                <option value="">None — invite a new person</option>
                {props.claimCandidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.displayName}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {props.smtpEnabled && (
            <Field orientation="responsive">
              <FieldLabel htmlFor="invite-email">Email (optional)</FieldLabel>
              <Input
                id="invite-email"
                type="email"
                placeholder="Leave blank to just get a link"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
          )}
          {createInvite.isError && (
            <FieldError>{createInvite.error.message}</FieldError>
          )}
          <Button type="submit" disabled={createInvite.isPending}>
            {createInvite.isPending ? "Creating…" : "Create invite"}
          </Button>
        </FieldGroup>
      </form>

      {emailedTo && (
        <p className="text-muted-foreground text-sm">
          Invite emailed to {emailedTo}.
        </p>
      )}
      {inviteLink && (
        <Field orientation="responsive">
          <FieldLabel htmlFor="invite-link">Invite link</FieldLabel>
          <div className="flex gap-2">
            <Input id="invite-link" readOnly value={inviteLink} />
            <Button
              type="button"
              variant="outline"
              onClick={() => void navigator.clipboard.writeText(inviteLink)}
            >
              Copy link
            </Button>
          </div>
        </Field>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Pending invites</h3>
        {!pendingInvites.data || pendingInvites.data.length === 0 ? (
          <p className="text-muted-foreground text-sm">No pending invites.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {pendingInvites.data.map((invite) => (
              <li
                key={invite.id}
                className="flex items-center justify-between gap-2 rounded-md border p-2"
              >
                <span>
                  {roleLabel(invite.role)} ·{" "}
                  {invite.expiresAt < new Date() ? "Expired" : "Pending"}
                </span>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={revokeInvite.isPending}
                  onClick={() => revokeInvite.mutate({ id: invite.id })}
                >
                  Revoke
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </FieldGroup>
  );
}
