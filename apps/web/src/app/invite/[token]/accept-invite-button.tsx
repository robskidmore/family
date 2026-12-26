"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

import { Button } from "@family/ui/button";
import { FieldError } from "@family/ui/field";

import { setActiveHouseholdCookie } from "~/lib/household-cookie";
import { useTRPC } from "~/trpc/react";

export function AcceptInviteButton(props: { token: string }) {
  const router = useRouter();
  const trpc = useTRPC();
  const [error, setError] = useState<string>();

  const acceptInvite = useMutation(
    trpc.invite.accept.mutationOptions({
      onSuccess: (household) => {
        setActiveHouseholdCookie(household.id);
        router.push("/");
        router.refresh();
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  return (
    <div className="flex flex-col gap-2">
      {error && <FieldError>{error}</FieldError>}
      <Button
        type="button"
        disabled={acceptInvite.isPending}
        onClick={() => acceptInvite.mutate({ token: props.token })}
      >
        {acceptInvite.isPending ? "Joining…" : "Join"}
      </Button>
    </div>
  );
}
