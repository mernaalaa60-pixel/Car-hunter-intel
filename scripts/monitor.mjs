import fs from "node:fs/promises";

const sourceConfig = JSON.parse(await fs.readFile("sources.json", "utf8"));
const statePath = "data/state.json";
let state = { listings: {} };
try { state = JSON.parse(await fs.readFile(statePath, "utf8")); } catch {}
state.listings ??= {};

const feeds = (sourceConfig.feeds ?? []).filter(feed =>
  feed && typeof feed.url === "string" && feed.authorized === true
);
const locationTerms = sourceConfig.includeLocationTerms ?? ["Cairo", "Giza", "القاهرة", "الجيزة"];
const alerts = [];

function tagValue(xml, wanted) {
  for (const match of xml.matchAll(/<(?:[A-Za-z0-9_.-]+:)?([A-Za-z0-9_.-]+)\b[^>]*>([\s\S]*?)<\/(?:[A-Za-z0-9_.-]+:)?\1\s*>/gi)) {
    if (match[1].toLowerCase() === wanted.toLowerCase()) {
      return match[2].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
        .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">").replace(/&#39;/g, "'").trim();
    }
  }
  return "";
}
function priceOf(value) {
  const found = [...String(value).matchAll(/(?:EGP|LE|جنيه|ج\.م)?\s*([\d,]{5,})(?:\s*(?:EGP|LE|جنيه|ج\.م))?/gi)]
    .map(m => Number(m[1].replaceAll(",", "")))
    .find(n => n >= 10000 && n <= 100000000);
  return found ?? null;
}
function isInTargetArea(value) {
  const normalized = String(value).toLowerCase();
  return locationTerms.some(term => normalized.includes(String(term).toLowerCase()));
}

for (const feed of feeds) {
  try {
    const response = await fetch(feed.url, {
      headers: { "user-agent": "CarHunterIntel/0.1 (permission-based feed reader)" },
      signal: AbortSignal.timeout(20000)
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const xml = await response.text();
    const entries = [...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)\s*>/gi)];
    for (const [, , entry] of entries) {
      const title = tagValue(entry, "title");
      const link = tagValue(entry, "link") || entry.match(/<link[^>]+href=["']([^"']+)/i)?.[1] || "";
      if (!title || !link) continue;
      const description = tagValue(entry, "description") || tagValue(entry, "summary") || tagValue(entry, "content");
      const locationText = title + " " + description;
      if (!isInTargetArea(locationText)) continue;
      const price = priceOf(locationText);
      const previous = state.listings[link];
      const now = new Date().toISOString();
      const current = { title, link, source: feed.name || new URL(feed.url).hostname, price, lastSeenAt: now, firstSeenAt: previous?.firstSeenAt || now };
      if (!previous && process.env.FIRST_RUN_ALERTS === "true") {
        alerts.push("NEW LISTING\n" + title + "\n" + link + (price ? "\nAsking: EGP " + price.toLocaleString("en-US") : ""));
      } else if (previous?.price && price && price < previous.price) {
        alerts.push("PRICE REDUCTION\n" + title + "\nOld: EGP " + previous.price.toLocaleString("en-US") + "\nNew: EGP " + price.toLocaleString("en-US") + "\n" + link);
      }
      state.listings[link] = current;
    }
    console.log("Read " + entries.length + " feed entries from " + (feed.name || feed.url));
  } catch (error) {
    console.error("Feed error for " + (feed.name || feed.url) + ": " + error.message);
  }
}

await fs.mkdir("data", { recursive: true });
await fs.writeFile(statePath, JSON.stringify(state, null, 2) + "\n");
const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
if (alerts.length && token && chatId) {
  for (const message of alerts) {
    const result = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: message, disable_web_page_preview: true })
    });
    if (!result.ok) console.error("Telegram send failed: HTTP " + result.status);
  }
} else if (alerts.length) {
  console.log("Telegram secrets are not configured; alerts were not sent.");
} else {
  console.log("No new listings or price reductions.");
}
