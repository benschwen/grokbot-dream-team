import { boundedText } from "./feed-body.mjs";
import { parseFeed } from "./trend-feeds.mjs";
import { guestIds } from "./guests.mjs";

export const diarySources = [
  { id: "doac-podcast", url: "https://rss2.flightcast.com/xmsftuzjjykcmqwolaqn6mdn" },
  { id: "doac-channel", url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCGq-a57w-aPwyi3pW7XLiHw" },
];

// Treat publisher bios as discovery hints only. Require the same name in
// the title to exclude sponsors and people merely cited in the notes.
function hints(block, title) {
  const transcript = block.match(/<podcast:transcript\b[^>]*?\burl=["'](https:\/\/rss\.flightcast\.com\/transcripts\/[\w-]+\.vtt)["']/i)?.[1];
  const notes = block.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i)?.[1] || "";
  const names = [];
  const intro = notes.replace(/<!\[CDATA\[|<[^>]*>/g, "\n").slice(0, 2000);
  for (const [name] of title.matchAll(/\b\p{Lu}[\p{Ll}’'-]+(?: \p{Lu}[\p{Ll}’'-]+){1,3}\b/gu)) {
    const person = name.replace(/^Dr /, "");
    const bio = intro.includes(person + " is ") || intro.includes(" is " + person + ",");
    const panel = intro.includes("roundtable brings together") && intro.includes(person);
    if ((bio || panel) && !names.includes(person)) names.push(person);
  }
  return { names, transcript };
}

export function diaryQueue(xml, source, skills, since = "") {
  const seen = new Set();
  const rows = [];
  for (const entry of parseFeed(xml, source, hints)) {
    const date = entry.publishedAt?.slice(0, 10);
    if ((date && date < since) || seen.has(entry.id)) continue;
    seen.add(entry.id);
    const members = guestIds(skills, entry.title, "bartlett");
    const excerpt = /^(?:most replayed |best )?moment\b|\breplay\b/i.test(entry.title)
      || Boolean(entry.url?.includes("/shorts/"));
    const candidates = excerpt ? [] : entry.names.filter(name => !guestIds(skills, name).length);
    rows.push({
      date: date || "UNKNOWN", source: source.id, id: entry.id, title: entry.title,
      url: entry.url || source.url, transcript: entry.transcript,
      format: excerpt ? "possible excerpt" : "unconfirmed", members, candidates,
    });
  }
  return rows;
}

export async function scanDiary(skills, since, request = fetch) {
  return Promise.all(diarySources.map(async source => {
    try {
      const response = await request(source.url, { signal: AbortSignal.timeout(25000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const xml = await boundedText(response, 16 * 1024 * 1024);
      return { source: source.id, rows: diaryQueue(xml, source, skills, since) };
    } catch (error) {
      return { source: source.id, error: error.message };
    }
  }));
}
