import { describe, expect, it } from "vitest";

import { createTestMailer } from "./mailer";

describe("createTestMailer", () => {
  it("records mail instead of sending it", async () => {
    const { mailer, sent } = createTestMailer();

    await mailer.sendMail({
      to: "ada@example.com",
      subject: "Hello",
      text: "World",
    });

    expect(sent).toEqual([
      { to: "ada@example.com", subject: "Hello", text: "World" },
    ]);
  });
});
