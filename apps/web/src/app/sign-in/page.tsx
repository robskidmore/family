"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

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

import { setActiveHouseholdCookie } from "~/lib/household-cookie";
import { useTRPC } from "~/trpc/react";

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}

function SignInForm() {
  const router = useRouter();
  const trpc = useTRPC();
  const token = useSearchParams().get("token") ?? undefined;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  const acceptInvite = useMutation(trpc.invite.accept.mutationOptions());

  async function handleSignIn(
    signInCall: () => Promise<{ error: { message?: string } | null }>,
    fallbackError: string,
  ) {
    setPending(true);
    setError(undefined);

    const { error: signInError } = await signInCall();

    if (signInError) {
      setPending(false);
      setError(signInError.message ?? fallbackError);
      return;
    }

    if (token) {
      try {
        const household = await acceptInvite.mutateAsync({ token });
        setActiveHouseholdCookie(household.id);
      } catch (acceptError) {
        setPending(false);
        setError(
          acceptError instanceof Error
            ? acceptError.message
            : "Couldn't join the Household",
        );
        return;
      }
    }

    router.push("/");
    router.refresh();
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    await handleSignIn(
      () => signIn.email({ email, password }),
      "Sign-in failed",
    );
  }

  async function onPasskeySignIn() {
    await handleSignIn(() => signIn.passkey(), "Passkey sign-in failed");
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
