import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";

import type { Database } from "./client";
import { invite } from "./schema";

/** How long a fresh invite stays usable. */
export const INVITE_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;

/** A fresh, unguessable token to hand to the invitee. Never stored as-is. */
export function generateInviteToken() {
  return randomBytes(32).toString("base64url");
}

export function hashInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** The invite a raw token points to, if it is not expired, used or revoked. */
export async function findValidInvite(db: Database, token: string) {
  const [found] = await db
    .select()
    .from(invite)
    .where(
      and(
        eq(invite.tokenHash, hashInviteToken(token)),
        isNull(invite.usedAt),
        isNull(invite.revokedAt),
        gt(invite.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return found;
}
