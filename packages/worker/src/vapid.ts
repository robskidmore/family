import { createECDH } from "node:crypto";

/** A VAPID key pair for Web Push: an uncompressed P-256 point and its scalar, base64url-encoded. */
export function generateVapidKeys() {
  const curve = createECDH("prime256v1");
  curve.generateKeys();

  return {
    publicKey: pad(curve.getPublicKey(), 65).toString("base64url"),
    privateKey: pad(curve.getPrivateKey(), 32).toString("base64url"),
  };
}

function pad(key: Buffer, length: number) {
  if (key.length >= length) return key;
  return Buffer.concat([Buffer.alloc(length - key.length), key]);
}
