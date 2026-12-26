"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

import { Button } from "@family/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
} from "@family/ui/field";
import { Input } from "@family/ui/input";

import { useTRPC } from "~/trpc/react";
import { DEFAULT_MEMBER_COLOR } from "./default-member-color";

export function AddMemberForm() {
  const router = useRouter();
  const trpc = useTRPC();
  const [displayName, setDisplayName] = useState("");
  const [color, setColor] = useState(DEFAULT_MEMBER_COLOR);

  const createMember = useMutation(
    trpc.member.create.mutationOptions({
      onSuccess: () => {
        setDisplayName("");
        router.refresh();
      },
    }),
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        createMember.mutate({ displayName, color });
      }}
    >
      <FieldGroup>
        <FieldLegend variant="label">Add a Member</FieldLegend>
        <Field orientation="responsive">
          <FieldLabel htmlFor="new-member-name">Name</FieldLabel>
          <Input
            id="new-member-name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            required
          />
        </Field>
        <Field orientation="responsive">
          <FieldLabel htmlFor="new-member-color">Color</FieldLabel>
          <Input
            id="new-member-color"
            type="color"
            className="w-16 p-1"
            value={color}
            onChange={(event) => setColor(event.target.value)}
          />
        </Field>
        {createMember.isError && (
          <FieldError>{createMember.error.message}</FieldError>
        )}
        <Button type="submit" disabled={createMember.isPending}>
          {createMember.isPending ? "Adding…" : "Add Member"}
        </Button>
      </FieldGroup>
    </form>
  );
}
