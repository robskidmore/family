"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { signIn } from "@family/auth/client";
import { Button } from "@family/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@family/ui/field";
import { Input } from "@family/ui/input";

import { useAcceptInviteOnAuth } from "~/lib/use-accept-invite";

export function SignInForm(props: { smtpEnabled: boolean }) {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? undefined;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  const acceptInviteIfPresent = useAcceptInviteOnAuth();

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

    const accepted = await acceptInviteIfPresent(token);
    if (!accepted.ok) {
      setPending(false);
      setError(accepted.message);
      return;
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

  async function onMagicLinkRequest() {
    setPending(true);
    setError(undefined);

    const { error: magicLinkError } = await signIn.magicLink({
      email,
      callbackURL: token ? `/invite/${token}` : "/",
    });

    setPending(false);
    if (magicLinkError) {
      setError(magicLinkError.message ?? "Couldn't send a sign-in link");
      return;
    }
    setMagicLinkSent(true);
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
          <FieldDescription>
            <a href="/forgot-password">Forgot password?</a>
          </FieldDescription>
          <FieldSeparator>or</FieldSeparator>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={onPasskeySignIn}
          >
            Sign in with a passkey
          </Button>
          {props.smtpEnabled &&
            (magicLinkSent ? (
              <FieldDescription>
                Check your email for a sign-in link.
              </FieldDescription>
            ) : (
              <Button
                type="button"
                variant="outline"
                disabled={pending || !email}
                onClick={onMagicLinkRequest}
              >
                Email me a sign-in link
              </Button>
            ))}
        </FieldGroup>
      </form>
    </main>
  );
}
