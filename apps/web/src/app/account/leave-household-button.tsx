"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

import { Button } from "@family/ui/button";
import { FieldError } from "@family/ui/field";

import { useTRPC } from "~/trpc/react";

export function LeaveHouseholdButton(props: { householdName: string }) {
  const router = useRouter();
  const trpc = useTRPC();
  const [error, setError] = useState<string>();

  const leaveHousehold = useMutation(
    trpc.member.leave.mutationOptions({
      onSuccess: () => {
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
        variant="destructive"
        disabled={leaveHousehold.isPending}
        onClick={() => leaveHousehold.mutate()}
      >
        Leave {props.householdName}
      </Button>
    </div>
  );
}
