import { createHmac } from "node:crypto";

/** HMAC-SHA256 of `${timestamp}.${body}`, so receivers can reject tampered or replayed requests. */
export function signPayload(secret: string, timestamp: string, body: string): string {
  return `sha256=${createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex")}`;
}
