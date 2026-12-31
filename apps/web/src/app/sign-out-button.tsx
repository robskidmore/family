"use client";

import { useRouter } from "next/navigation";

import { signOut } from "@family/auth/client";
import { Button } from "@family/ui/button";

export function SignOutButton() {
  const router = useRouter();

  return (
    <Button
      variant="outline"
      onClick={async () => {
        await signOut();
        router.push("/sign-in");
        router.refresh();
      }}
    >
      Sign out
    </Button>
  );
}
