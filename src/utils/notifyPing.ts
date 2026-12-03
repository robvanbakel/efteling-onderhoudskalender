import { createPing, type NotificationPayload } from "@robvanbakel/ping";

export const PING_SOURCE = "efteling-onderhoudskalender";

/**
 * Sends a notification to Ping. Does nothing without an API key, so local
 * development stays quiet unless PING_API_KEY is set in `.dev.vars`.
 * Never throws: a Ping outage must not break the feed.
 */
export const notifyPing = async (
  apiKey: string | undefined,
  payload: Omit<NotificationPayload, "source">,
) => {
  if (!apiKey) return;

  try {
    await createPing({ apiKey, timeoutMs: 5000 }).notify({
      ...payload,
      source: PING_SOURCE,
    });
  } catch (error) {
    console.error("[ping] notify failed:", error);
  }
};

export const errorMessage = (error: unknown) =>
  (error instanceof Error ? error.message : String(error)).slice(0, 4000);
