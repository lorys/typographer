import { signPayload } from "./signPayload.js";
import type { WebhookPayload } from "./buildWebhookPayload.js";

const TIMEOUT_MS = 30_000;

/** POSTs the payload. Resolves on any 2xx, throws otherwise. */
export async function sendWebhook(url: string, secret: string, payload: WebhookPayload): Promise<void> {
  const body = JSON.stringify(payload);
  const timestamp = String(Math.floor(Date.now() / 1000));

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "Typographer",
      "X-Typographer-Event": payload.event,
      // Same value on every retry: receivers should dedupe on it.
      "X-Typographer-Delivery": payload.article.id,
      "X-Typographer-Timestamp": timestamp,
      "X-Typographer-Signature": signPayload(secret, timestamp, body),
    },
    body,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Webhook answered ${response.status} ${response.statusText} ${text.slice(0, 200)}`.trim());
  }
}
