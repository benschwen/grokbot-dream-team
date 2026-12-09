import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { invoke } from "../index.mjs";
import { dataPaths } from "./store.mjs";
import { parseFeed, SOURCES } from "./trend-feeds.mjs";

const rss = `<rss><channel>
  <item><title>Roofing &amp; automation</title><link>https://example.com/feed</link><pubDate>Wed, 9 Dec 2026 02:00:00 GMT</pubDate></item>
  <item><title>Retail automation</title><link>https://example.com/feed</link><pubDate>Wed, 9 Dec 2026 03:00:00 GMT</pubDate></item>
</channel></rss>`;
const atom = `<feed><entry><title type="text">Launch &lt;today&gt;</title>
  <id>tag:example,2026:1</id><link rel="alternate" href="https://example.com/one?a=1&amp;b=2"/>
  <published>2026-12-08T12:00:00Z</published></entry></feed>`;

test("parse RSS and Atom using stable item identities", () => {
  const items = parseFeed(rss, SOURCES[0]);
  assert.equal(items.length, 2);
  assert.notEqual(items[0].id, items[1].id);
  assert.equal(items[0].title, "Roofing & automation");
  assert.equal(items[0].publishedAt, "2026-12-09T02:00:00.000Z");
  const atomEntry = parseFeed(atom, SOURCES[1])[0];
  assert.equal(atomEntry.title, "Launch <today>");
  assert.equal(atomEntry.url, "https://example.com/one?a=1&b=2");
  assert.throws(() => parseFeed("<html>upstream error</html>", SOURCES[0]));
});

test("scans retain first-seen times, preserve failed sources, and remain private", (t) => {
  const root = mkdtempSync(join(tmpdir(), "desk-trends-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const paths = dataPaths(root, { adapter: "files", publicEvents: join(root, "public.jsonl") });
  let time = new Date("2026-12-09T10:00:00Z");
  const first = parseFeed(rss, SOURCES[0]);
  const second = parseFeed(atom, SOURCES[1]);
  const ctx = { paths, clock: () => time, logger() {}, trendFetch: () => [
    { source: SOURCES[0].id, ok: true, entries: first },
    { source: SOURCES[1].id, ok: true, entries: second },
  ] };
  let scan = invoke("trends.scan", {}, ctx);
  assert.equal(scan.data.added, 3);
  time = new Date("2026-12-09T11:00:00Z");
  ctx.trendFetch = () => [
    { source: SOURCES[0].id, ok: true, entries: first },
    { source: SOURCES[1].id, ok: false, error: "HTTP 503" },
  ];
  scan = invoke("trends.scan", {}, ctx);
  assert.equal(scan.data.added, 0);
  assert.equal(scan.data.sources.find((source) => source.id === SOURCES[1].id).error, "HTTP 503");
  const listed = invoke("trends.list", { query: "launch" }, ctx).data;
  assert.equal(listed.entries.length, 1);
  assert.equal(listed.entries[0].firstSeen, "2026-12-09T10:00:00.000Z");
  assert.equal(listed.entries[0].lastSeen, "2026-12-09T10:00:00.000Z");
  assert.equal(listed.sources.find((source) => source.id === SOURCES[1].id).lastSuccess, "2026-12-09T10:00:00.000Z");
  const oldNewlySeen = parseFeed(`<rss><item><title>Earlier announcement, just observed</title><guid>new</guid>
    <pubDate>Tue, 1 Dec 2026 00:00:00 GMT</pubDate></item></rss>`, SOURCES[0]);
  ctx.trendFetch = () => [{ source: SOURCES[0].id, ok: true, entries: [...first, ...oldNewlySeen] }];
  assert.equal(invoke("trends.scan", {}, ctx).data.added, 1);
  const fresh = invoke("trends.list", { source: SOURCES[0].id, newSince: "2026-12-09T10:30:00Z" }, ctx);
  assert.equal(fresh.data.entries.length, 1);
  assert.match(fresh.data.entries[0].title, /just observed/);
  assert.equal(invoke("trends.list", { newSince: "2026-12-09T10:30:00" }, ctx).ok, false);
  ctx.trendFetch = () => [{ source: SOURCES[0].id, ok: false, error: "unavailable" }];
  assert.equal(invoke("trends.scan", {}, ctx).data.successfulSources, 0);
  assert.equal(invoke("trends.list", {}, ctx).data.sources[0].error, "unavailable");
  assert.equal(invoke("trends.list", {}, ctx).data.entries.length, 4);
  assert.equal(invoke("export.public", {}, ctx).data.jsonl, "");
});
