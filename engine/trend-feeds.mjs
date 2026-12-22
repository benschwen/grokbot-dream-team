import { createHash } from "node:crypto";

export const SOURCES = [
  { id: "search-docs", name: "Google Search documentation updates", url: "https://developers.google.com/search/updates/search_docs_updates.rss" },
  { id: "google-ads", name: "Google Ads and measurement developers", url: "https://developers.google.com/ads/blog/rss.xml" },
  { id: "youtube", name: "YouTube official blog", url: "https://blog.youtube/rss/" },
  { id: "shopify", name: "Shopify changelog", url: "https://changelog.shopify.com/feed" },
  { id: "openai", name: "OpenAI news", url: "https://openai.com/news/rss.xml" },
  { id: "google-ai", name: "Google AI news", url: "https://blog.google/technology/ai/rss/" },
  { id: "trends-us", name: "Google Trends trending now in the US", url: "https://trends.google.com/trending/rss?geo=US" },
];

function decode(text) {
  return text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(x[0-9a-f]+|\d+);|&(amp|lt|gt|quot|apos);/gi, (match, numeric, named) => {
      if (numeric) {
        const value = numeric[0].toLowerCase() === "x" ? parseInt(numeric.slice(1), 16) : Number(numeric);
        return value > 0 && value <= 0x10ffff && !(value >= 0xd800 && value <= 0xdfff)
          ? String.fromCodePoint(value) : "";
      }
      return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[named.toLowerCase()];
    }).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim();
}

function textTag(xml, tag) {
  const match = xml.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}\\s*>`, "i"));
  return match ? decode(match[1]) : "";
}

function linkTag(xml) {
  const text = textTag(xml, "link");
  if (text) return text;
  for (const match of xml.matchAll(/<link\b([^>]*?)\/?\s*>/gi)) {
    const attrs = match[1];
    if (/\brel\s*=\s*["']self["']/i.test(attrs)) continue;
    const href = attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i);
    if (href) return decode(href[1]);
  }
  return "";
}

export function parseFeed(xml, source, enrich) {
  if (!/<(?:rss|feed)\b/i.test(xml)) throw new Error("Response is not an RSS or Atom feed.");
  const blocks = [...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)];
  if (!blocks.length) throw new Error("The feed did not contain any entries.");
  const entries = [];
  for (const [, , block] of blocks) {
    const title = textTag(block, "title");
    const url = linkTag(block);
    const id = textTag(block, "guid") || textTag(block, "id") || (url && `${url}\0${title}`);
    if (!title || !id) continue;
    let link = null;
    try {
      const parsed = new URL(url);
      if ((parsed.protocol === "https:" || parsed.protocol === "http:") && !parsed.username && !parsed.password) link = parsed.href;
    } catch {
      // A valid identifier can still represent an item with no link.
    }
    const rawDate = textTag(block, "pubDate") || textTag(block, "published") || textTag(block, "updated");
    const date = Date.parse(rawDate);
    entries.push({
      id: createHash("sha256").update(source.id).update("\0").update(id).digest("hex"),
      ...(enrich ? enrich(block, title) : {}),
      source: source.id, title: title.slice(0, 400), url: link,
      publishedAt: Number.isFinite(date) ? new Date(date).toISOString() : null,
    });
  }
  if (!entries.length) throw new Error("The feed contained no usable entries.");
  return entries;
}
