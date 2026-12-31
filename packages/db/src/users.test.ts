import { describe, expect, it } from "vitest";

import { user } from "./schema";
import { createTestDb } from "./testing";
import { hasAnyUser } from "./users";

describe("hasAnyUser", () => {
  it("is false on a freshly migrated database", async () => {
    const db = await createTestDb();

    await expect(hasAnyUser(db)).resolves.toBe(false);
  });

  it("is true once a User row exists", async () => {
    const db = await createTestDb();
    await db.insert(user).values({
      id: "u1",
      name: "Ada",
      email: "ada@example.com",
    });

    await expect(hasAnyUser(db)).resolves.toBe(true);
  });
});
