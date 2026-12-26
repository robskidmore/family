"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { resetPassword } from "@family/auth/client";
import { Button } from "@family/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@family/ui/field";
import { Input } from "@family/ui/input";

export function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!token) {
      setError("This reset link is no longer valid");
      return;
    }

    setPending(true);
    setError(undefined);

    const { error: resetError } = await resetPassword({
      newPassword,
      token,
    });

    if (resetError) {
      setPending(false);
      setError(resetError.message ?? "Couldn't reset your password");
      return;
    }

    router.push("/sign-in");
  }

  return (
    <main className="container flex min-h-screen max-w-sm flex-col justify-center gap-6">
      <h1 className="text-2xl font-bold">Choose a new password</h1>
      <form onSubmit={onSubmit}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="new-password">New password</FieldLabel>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              minLength={8}
              required
            />
          </Field>
          {error && <FieldError>{error}</FieldError>}
          <Button type="submit" disabled={pending || !token}>
            {pending ? "Saving…" : "Save password"}
          </Button>
        </FieldGroup>
      </form>
    </main>
  );
}
