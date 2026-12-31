"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

import { FieldError } from "@family/ui/field";

import { roleLabel } from "~/lib/role-label";
import { useTRPC } from "~/trpc/react";

const assignableRoles = ["admin", "adult", "helper"] as const;

export function RoleSelect(props: {
  memberId: string;
  displayName: string;
  role: (typeof assignableRoles)[number];
}) {
  const router = useRouter();
  const trpc = useTRPC();
  const [error, setError] = useState<string>();

  const setRole = useMutation(
    trpc.member.setRole.mutationOptions({
      onSuccess: () => {
        setError(undefined);
        router.refresh();
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  return (
    <div className="flex flex-col items-end gap-1">
      <select
        aria-label={`Role for ${props.displayName}`}
        className="border-input h-8 rounded-md border bg-transparent px-2 text-sm"
        value={props.role}
        disabled={setRole.isPending}
        onChange={(event) =>
          setRole.mutate({
            id: props.memberId,
            role: event.target.value as (typeof assignableRoles)[number],
          })
        }
      >
        {assignableRoles.map((option) => (
          <option key={option} value={option}>
            {roleLabel(option)}
          </option>
        ))}
      </select>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}
