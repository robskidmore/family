"use client";

import { useMutation } from "@tanstack/react-query";

import { setActiveHouseholdCookie } from "~/lib/household-cookie";
import { useTRPC } from "~/trpc/react";

/**
 * Redeems an invite token once sign-in or sign-up has succeeded. A missing
 * token is a no-op success, so callers can always await this before moving on.
 */
export function useAcceptInviteOnAuth() {
  const trpc = useTRPC();
  const acceptInvite = useMutation(trpc.invite.accept.mutationOptions());

  return async function acceptInviteIfPresent(token: string | undefined) {
    if (!token) return { ok: true as const };

    try {
      const household = await acceptInvite.mutateAsync({ token });
      setActiveHouseholdCookie(household.id);
      return { ok: true as const };
    } catch (error) {
      return {
        ok: false as const,
        message:
          error instanceof Error
            ? error.message
            : "Couldn't join the Household",
      };
    }
  };
}
