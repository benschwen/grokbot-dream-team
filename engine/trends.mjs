import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { learningOperation } from "./store.mjs";
import { SOURCES } from "./trend-feeds.mjs";

export function fetchTrends() {
  const worker = fileURLToPath(new URL("./trend-fetch.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [worker], {
    encoding: "utf8", timeout: 16000, maxBuffer: 3000000, windowsHide: true,
  });
  if (result.error) throw new Error(`Trend scan failed: ${result.error.message}`);
  if (result.status !== 0) throw new Error("Trend scan failed to collect the source feeds.");
  return JSON.parse(result.stdout);
}

export function scanTrends({ paths, clock, trendFetch = fetchTrends }) {
  const results = trendFetch();
  const observedAt = clock().toISOString();
  return learningOperation(paths, (store) => store.transaction(() => {
    const previous = store.get("trend-history") || { entries: [], sources: [] };
    const known = new Map(previous.entries.map((item) => [item.id, item]));
    let added = 0;
    for (const result of results) {
      if (!result.ok) continue;
      for (const entry of result.entries) {
        const existing = known.get(entry.id);
        if (!existing) added += 1;
        known.set(entry.id, {
          ...entry, firstSeen: existing?.firstSeen || observedAt, lastSeen: observedAt,
        });
      }
    }
    const sources = SOURCES.map((source) => {
      const result = results.find((item) => item.source === source.id);
      const prior = previous.sources.find((item) => item.id === source.id);
      return {
        id: source.id, name: source.name, url: source.url,
        lastAttempt: observedAt, lastSuccess: result?.ok ? observedAt : prior?.lastSuccess || null,
        error: result?.ok ? null : result?.error || "No result",
      };
    });
    const entries = [...known.values()].sort((a, b) => b.lastSeen.localeCompare(a.lastSeen)
      || (b.publishedAt || "").localeCompare(a.publishedAt || "") || a.id.localeCompare(b.id)).slice(0, 2000);
    store.put("trend-history", { entries, sources });
    return { observedAt, added, sources, total: entries.length, successfulSources: results.filter((item) => item.ok).length };
  }));
}

export function listTrends({ query = "", source = "", newSince, limit = 20 }, { paths }) {
  let since = null;
  if (newSince !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(newSince)
      || !Number.isFinite(Date.parse(newSince))) throw new Error("newSince must be an ISO timestamp with a timezone.");
    since = new Date(newSince).toISOString();
  }
  const saved = learningOperation(paths, (store) => store.get("trend-history"));
  if (!saved) return { entries: [], sources: [], scanned: false };
  const needle = query.toLocaleLowerCase().trim();
  const entries = saved.entries.filter((entry) => (!needle || entry.title.toLocaleLowerCase().includes(needle))
    && (!source || entry.source === source) && (!since || entry.firstSeen >= since))
    .sort((a, b) => (since ? b.firstSeen.localeCompare(a.firstSeen) : 0)
      || (b.publishedAt || "").localeCompare(a.publishedAt || "")
      || b.firstSeen.localeCompare(a.firstSeen) || a.id.localeCompare(b.id))
    .slice(0, Math.max(0, Math.min(200, Math.floor(limit))));
  return { entries, sources: saved.sources, scanned: true };
}
