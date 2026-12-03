import type { KVNamespace } from "@cloudflare/workers-types";
import { Hono, type Context } from "hono";

import { differenceInMinutes } from "date-fns";
import { fetchData } from "./utils/fetchData";
import { generateIcs } from "./utils/generateIcs";
import { appendStatus, type Item, type Status } from "./utils/appendStatus";
import { sendNotification } from "./utils/sendNotification.tsx";
import { errorMessage, notifyPing } from "./utils/notifyPing";

const MAX_CACHE_AGE_IN_MINUTES = 60;
const CACHE_STORE = "efteling-onderhoudskalender-cache";

type Env = {
  Bindings: {
    [CACHE_STORE]: KVNamespace<"attractions">;
    RESEND_API_KEY: string;
    NOTIFICATION_TO: string;
    PING_API_KEY?: string;
  };
};

const app = new Hono<Env>();

const loadAttractions = async (c: Context<Env>) => {
  try {
    return await fetchData({ cacheStore: c.env[CACHE_STORE] });
  } catch (error) {
    c.executionCtx.waitUntil(
      notifyPing(c.env.PING_API_KEY, {
        type: "error",
        title: "Fetching the calendar data failed",
        message: errorMessage(error),
        // At most one alert per hour while the Efteling site keeps failing.
        dedupeKey: "fetch-error",
      }),
    );
    throw error;
  }
};

const summarizeChanges = (changes: (Item & { status?: Status })[]) =>
  changes
    .map(
      ({ status, name, from, to }) =>
        `${status}: ${name} (${from ?? "?"} – ${to})`,
    )
    .join("\n");

const countStatus = (changes: (Item & { status?: Status })[], status: Status) =>
  String(changes.filter((item) => item.status === status).length);

app.get("/feed", async (c) => {
  const feedCache = await c.env[CACHE_STORE].get<{
    timestamp: string;
    data: {
      name: string;
      to: string;
      from: string | null;
      period: string;
    }[];
  }>("attractions", "json");

  if (!feedCache) {
    const attractions = await loadAttractions(c);

    const icsString = generateIcs(attractions);
    return c.body(icsString);
  }

  const cacheAge = differenceInMinutes(new Date(), feedCache.timestamp);

  if (cacheAge < MAX_CACHE_AGE_IN_MINUTES) {
    const icsString = generateIcs(feedCache.data, feedCache.timestamp);
    return c.body(icsString);
  }

  const attractions = await loadAttractions(c);

  const attractionsWithStatus = appendStatus(feedCache.data, attractions);
  const changes = attractionsWithStatus.filter(({ status }) => !!status);

  if (changes.length > 0) {
    const summary = summarizeChanges(changes);

    try {
      const email = await sendNotification(
        c.env.RESEND_API_KEY,
        c.env.NOTIFICATION_TO,
        attractionsWithStatus,
      );

      c.executionCtx.waitUntil(
        notifyPing(c.env.PING_API_KEY, {
          type: "success",
          title: "Notification email sent",
          message: summary.slice(0, 4000),
          data: {
            added: countStatus(changes, "ADDED"),
            updated: countStatus(changes, "UPDATED"),
            removed: countStatus(changes, "REMOVED"),
            ...(email?.id ? { emailId: email.id } : {}),
          },
        }),
      );
    } catch (error) {
      // The cache already holds the new data, so this change will not be
      // detected again: the summary in the alert is the only record of it.
      console.error("Sending the notification email failed:", error);
      c.executionCtx.waitUntil(
        notifyPing(c.env.PING_API_KEY, {
          type: "error",
          title: "Sending the notification email failed",
          message: `${errorMessage(error)}\n\nChanges:\n${summary}`.slice(
            0,
            4000,
          ),
        }),
      );
    }
  }

  const icsString = generateIcs(attractions);
  return c.body(icsString);
});

export default app;
