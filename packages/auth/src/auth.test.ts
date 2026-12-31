import { describe, expect, it } from "vitest";

import { createTestDb } from "@family/db/testing";

import { createAuth } from "./index";
import { createTestMailer } from "./mailer";

const authOpts = {
  secret: "test-secret-test-secret-test-secret",
  signupMode: "open" as const,
  baseURL: "http://localhost:3000",
};

describe("createAuth without SMTP", () => {
  it("refuses to start a password reset by email", async () => {
    const db = await createTestDb();
    const auth = createAuth({ db, ...authOpts, mailer: null });
    await auth.api.signUpEmail({
      body: {
        name: "Grace",
        email: "grace@example.com",
        password: "original-password",
      },
    });

    await expect(
      auth.api.requestPasswordReset({ body: { email: "grace@example.com" } }),
    ).rejects.toMatchObject({ body: { code: "RESET_PASSWORD_DISABLED" } });
  });

  it("doesn't offer magic-link sign-in", async () => {
    const db = await createTestDb();
    const auth = createAuth({ db, ...authOpts, mailer: null });

    expect(auth.api.signInMagicLink).toBeUndefined();
  });
});

describe("createAuth with SMTP", () => {
  it("emails a password reset link", async () => {
    const db = await createTestDb();
    const { mailer, sent } = createTestMailer();
    const auth = createAuth({ db, ...authOpts, mailer });
    await auth.api.signUpEmail({
      body: {
        name: "Grace",
        email: "grace@example.com",
        password: "original-password",
      },
    });

    await auth.api.requestPasswordReset({
      body: { email: "grace@example.com" },
    });

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: "grace@example.com" });
    expect(sent[0]?.text).toContain("/reset-password/");
  });

  it("emails a working magic sign-in link", async () => {
    const db = await createTestDb();
    const { mailer, sent } = createTestMailer();
    const auth = createAuth({ db, ...authOpts, mailer });
    await auth.api.signUpEmail({
      body: {
        name: "Grace",
        email: "grace@example.com",
        password: "original-password",
      },
    });

    await auth.api.signInMagicLink({
      body: { email: "grace@example.com" },
      headers: new Headers(),
    });

    expect(sent).toHaveLength(1);
    const token = /token=([^&\s]+)/.exec(sent[0]?.text ?? "")?.[1];
    if (!token) throw new Error("No token found in the sent magic link");

    const verified = (await auth.api
      .magicLinkVerify({
        query: { token, callbackURL: "/" },
        headers: new Headers(),
      })
      .catch((error: unknown) => error)) as {
      statusCode: number;
      headers: Headers;
    };

    expect(verified.statusCode).toBe(302);
    expect(verified.headers.get("location")).toBeTruthy();
  });

  it("never lets a magic link sign up a new User", async () => {
    const db = await createTestDb();
    const { mailer, sent } = createTestMailer();
    const auth = createAuth({ db, ...authOpts, mailer });

    await auth.api.signInMagicLink({
      body: { email: "stranger@example.com" },
      headers: new Headers(),
    });
    const token = /token=([^&\s]+)/.exec(sent[0]?.text ?? "")?.[1];
    if (!token) throw new Error("No token found in the sent magic link");

    const verified = (await auth.api
      .magicLinkVerify({
        query: { token, callbackURL: "/", errorCallbackURL: "/error" },
        headers: new Headers(),
      })
      .catch((error: unknown) => error)) as { headers: Headers };

    expect(verified.headers.get("location")).toContain(
      "new_user_signup_disabled",
    );
  });
});
