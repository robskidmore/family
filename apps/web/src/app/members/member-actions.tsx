"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

import { Button } from "@family/ui/button";
import { Input } from "@family/ui/input";

import { useTRPC } from "~/trpc/react";
import { DEFAULT_MEMBER_COLOR } from "./default-member-color";

export function MemberActions(props: {
  member: {
    id: string;
    displayName: string;
    color: string | null;
    userId: string | null;
  };
}) {
  const router = useRouter();
  const trpc = useTRPC();
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(props.member.displayName);
  const [color, setColor] = useState(
    props.member.color ?? DEFAULT_MEMBER_COLOR,
  );
  const [temporaryPassword, setTemporaryPassword] = useState<string>();

  const updateMember = useMutation(
    trpc.member.update.mutationOptions({
      onSuccess: () => {
        setEditing(false);
        router.refresh();
      },
    }),
  );
  const archiveMember = useMutation(
    trpc.member.archive.mutationOptions({
      onSuccess: () => router.refresh(),
    }),
  );
  const resetPassword = useMutation(
    trpc.member.resetPassword.mutationOptions({
      onSuccess: (result) => setTemporaryPassword(result.temporaryPassword),
    }),
  );

  if (editing) {
    return (
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          updateMember.mutate({ id: props.member.id, displayName, color });
        }}
      >
        <Input
          aria-label="Name"
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          required
        />
        <Input
          aria-label="Color"
          type="color"
          className="w-12 p-1"
          value={color}
          onChange={(event) => setColor(event.target.value)}
        />
        <Button type="submit" size="sm" disabled={updateMember.isPending}>
          Save
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setEditing(false)}
        >
          Cancel
        </Button>
      </form>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setEditing(true)}
        >
          Edit
        </Button>
        {props.member.userId && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={resetPassword.isPending}
            onClick={() => resetPassword.mutate({ id: props.member.id })}
          >
            Reset password
          </Button>
        )}
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={archiveMember.isPending}
          onClick={() => archiveMember.mutate({ id: props.member.id })}
        >
          Archive
        </Button>
      </div>
      {temporaryPassword && (
        <p className="text-muted-foreground text-xs">
          New password: <code>{temporaryPassword}</code>
        </p>
      )}
    </div>
  );
}
