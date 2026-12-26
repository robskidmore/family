"use client";

import { useState } from "react";

import { requestPasswordReset } from "@family/auth/client";
import { Button } from "@family/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@family/ui/field";
import { Input } from "@family/ui/input";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(undefined);

    const { error: resetError } = await requestPasswordReset({
      email,
      redirectTo: "/reset-password",
    });

    setPending(false);
    if (resetError) {
      setError(resetError.message ?? "Couldn't start a password reset");
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <p className="text-muted-foreground">
        If that email has an account, check your inbox for a reset link.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <Button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </FieldGroup>
    </form>
  );
}
