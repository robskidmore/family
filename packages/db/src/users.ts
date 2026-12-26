import type { Database } from "./client";
import { user } from "./schema";

/** Whether any User has ever signed up on this instance. */
export async function hasAnyUser(db: Database) {
  const [row] = await db.select({ id: user.id }).from(user).limit(1);
  return row !== undefined;
}
