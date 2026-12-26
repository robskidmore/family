import { describe, expect, it } from "vitest";

import { generateVapidKeys } from "./vapid";

describe("generateVapidKeys", () => {
  it("returns a public and private key as base64url text", () => {
    const keys = generateVapidKeys();

    expect(Buffer.from(keys.publicKey, "base64url")).toHaveLength(65);
    expect(Buffer.from(keys.privateKey, "base64url")).toHaveLength(32);
  });

  it("returns an uncompressed EC point as the public key", () => {
    const keys = generateVapidKeys();

    expect(Buffer.from(keys.publicKey, "base64url")[0]).toBe(0x04);
  });

  it("returns a different key pair on every call", () => {
    const first = generateVapidKeys();
    const second = generateVapidKeys();

    expect(first.publicKey).not.toEqual(second.publicKey);
  });
});
