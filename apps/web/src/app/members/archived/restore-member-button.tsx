"use client";

import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

import { Button } from "@family/ui/button";

import { useTRPC } from "~/trpc/react";

export function RestoreMemberButton(props: { memberId: string }) {
  const router = useRouter();
  const trpc = useTRPC();

  const restoreMember = useMutation(
    trpc.member.restore.mutationOptions({
      onSuccess: () => router.refresh(),
    }),
  );

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={restoreMember.isPending}
      onClick={() => restoreMember.mutate({ id: props.memberId })}
    >
      Restore
    </Button>
  );
}
