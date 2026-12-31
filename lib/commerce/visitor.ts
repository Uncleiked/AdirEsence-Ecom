// Only a coarse first-touch channel travels with the daily event.
// Query strings, referring pages and account identifiers stay out of storage.
export const channels = [
  "Google",
  "Bing",
  "ChatGPT",
  "Gemini",
  "Claude",
  "Perplexity",
  "Grok",
  "Groq",
  "Instagram",
  "TikTok",
  "Facebook",
  "Other referral",
  "Direct or unknown",
] as const;
export type Channel = (typeof channels)[number];
const domains: Record<string, Channel> = {
  "google.com": "Google",
  "google.com.ng": "Google",
  "google.co.uk": "Google",
  "google.ca": "Google",
  "google.co.za": "Google",
  "bing.com": "Bing",
  "chatgpt.com": "ChatGPT",
  "chat.openai.com": "ChatGPT",
  "gemini.google.com": "Gemini",
  "claude.ai": "Claude",
  "claude.com": "Claude",
  "perplexity.ai": "Perplexity",
  "grok.com": "Grok",
  "groq.com": "Groq",
  "instagram.com": "Instagram",
  "tiktok.com": "TikTok",
  "facebook.com": "Facebook",
};
function channelForHost(host: string) {
  const name = host.toLowerCase().replace(/\.$/, "");
  return Object.keys(domains)
    .sort((a, b) => b.length - a.length)
    .find((domain) => name === domain || name.endsWith("." + domain));
}
export function visitSource(href: string, referrer: string): Channel {
  try {
    const current = new URL(href);
    const tag = current.searchParams.get("utm_source")?.trim().toLowerCase();
    if (tag) {
      const alias = channels.find((c) => c.toLowerCase() === tag);
      if (alias) return alias;
      const domain = channelForHost(tag);
      if (domain) return domains[domain];
    }
    if (!referrer) return "Direct or unknown";
    const from = new URL(referrer);
    if (from.origin === current.origin) return "Direct or unknown";
    const domain = channelForHost(from.hostname);
    return domain ? domains[domain] : "Other referral";
  } catch {
    return "Direct or unknown";
  }
}

// Keep the last active date instead of a permanent visitor ID. For any
// reporting period, only the first day has a previous date before its start.
export function dailyIdentity(
  cached: string | null,
  day: string,
  uuid: () => string,
) {
  const [last, id, previous] = (cached || "").split(".");
  const valid = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value) &&
    value < day;
  const reuse =
    last === day &&
    /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id || "");
  const visitor = reuse ? id : uuid();
  const prior = reuse ? previous : last;
  const previousDay = valid(prior) ? prior : null;
  return {
    visitor,
    previousDay,
    value: [day, visitor, previousDay || ""].join("."),
  };
}
