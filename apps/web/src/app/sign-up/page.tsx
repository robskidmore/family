"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { signUp } from "@family/auth/client";
import { Button } from "@family/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@family/ui/field";
import { Input } from "@family/ui/input";

import { useAcceptInviteOnAuth } from "~/lib/use-accept-invite";

export default function SignUpPage() {
  return (
    <Suspense>
      <SignUpForm />
    </Suspense>
  );
}

function SignUpForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? undefined;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  const acceptInviteIfPresent = useAcceptInviteOnAuth();

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(undefined);

    const { error: signUpError } = await signUp.email({
      name,
      email,
      password,
      ...(token ? { inviteToken: token } : {}),
    });

    if (signUpError) {
      setPending(false);
      setError(signUpError.message ?? "Sign-up failed");
      return;
    }

    const accepted = await acceptInviteIfPresent(token);
    if (!accepted.ok) {
      setPending(false);
      setError(accepted.message);
      return;
    }

    router.push(token ? "/" : "/setup");
    router.refresh();
  }

  return (
    <main className="container flex min-h-screen max-w-sm flex-col justify-center gap-6">
      <h1 className="text-2xl font-bold">Sign up</h1>
      <form onSubmit={onSubmit}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </Field>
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
              minLength={8}
              required
            />
          </Field>
          {error && <FieldError>{error}</FieldError>}
          <Button type="submit" disabled={pending}>
            {pending ? "Signing up…" : "Sign up"}
          </Button>
          <FieldDescription>
            Already have an account? <a href="/sign-in">Sign in</a>
          </FieldDescription>
        </FieldGroup>
      </form>
    </main>
  );
}
