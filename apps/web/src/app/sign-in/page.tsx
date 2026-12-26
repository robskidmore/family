"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { signIn } from "@family/auth/client";
import { Button } from "@family/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@family/ui/field";
import { Input } from "@family/ui/input";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(undefined);

    const { error: signInError } = await signIn.email({ email, password });

    if (signInError) {
      setPending(false);
      setError(signInError.message ?? "Sign-in failed");
      return;
    }

    router.push("/");
    router.refresh();
  }

  async function onPasskeySignIn() {
    setPending(true);
    setError(undefined);

    const { error: passkeyError } = await signIn.passkey();

    if (passkeyError) {
      setPending(false);
      setError(passkeyError.message ?? "Passkey sign-in failed");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="container flex min-h-screen max-w-sm flex-col justify-center gap-6">
      <h1 className="text-2xl font-bold">Sign in</h1>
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
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </Field>
          {error && <FieldError>{error}</FieldError>}
          <Button type="submit" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </Button>
          <FieldSeparator>or</FieldSeparator>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={onPasskeySignIn}
          >
            Sign in with a passkey
          </Button>
        </FieldGroup>
      </form>
    </main>
  );
}
