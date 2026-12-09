import { SOURCES, parseFeed } from "./trend-feeds.mjs";

async function boundedText(response, maxBytes) {
  if (!response.body) throw new Error("The response body was empty.");
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxBytes) throw new Error("The feed exceeded the size limit.");
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks).toString("utf8");
}

const results = await Promise.all(SOURCES.map(async (source) => {
  try {
    const response = await fetch(source.url, {
      signal: AbortSignal.timeout(12000),
      headers: { "user-agent": "DreamTeamDesk/1.0 (+https://github.com/benschwen/grokbot-dream-team)" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const xml = await boundedText(response, 1500000);
    return { source: source.id, ok: true, entries: parseFeed(xml, source).slice(0, 100) };
  } catch (error) {
    return { source: source.id, ok: false, error: error.message };
  }
}));
process.stdout.write(JSON.stringify(results));
