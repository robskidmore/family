import { randomBytes } from "node:crypto";
import { hashPassword } from "better-auth/crypto";

/** A fresh password strong enough for Better Auth's default policy, for an Admin to hand to a User. */
export function generateTemporaryPassword() {
  return randomBytes(12).toString("base64url");
}

/** Hashes a password the same way Better Auth's default email-and-password provider does. */
export { hashPassword as hashCredentialPassword };
