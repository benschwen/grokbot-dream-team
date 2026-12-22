import assert from "node:assert/strict";
import test from "node:test";
import { diaryQueue, diarySources, scanDiary } from "./diary.mjs";

const skills = [
  { id: "host", name: "Pat Host" },
  { id: "guest", name: "Jo Jones", aliases: ["Jo Jay"] },
  { id: "bartlett", name: "Steven Bartlett" },
];
const item = `<item><guid>a</guid><title>Jo Jay and Casey Hill: Test</title>
<description>Jo Jay is a writer. Joining her is Casey Hill, a producer.</description>
<pubDate>Tue, 22 Dec 2026 04:00:00 GMT</pubDate>
<podcast:transcript url="https://rss.flightcast.com/transcripts/test.vtt"/></item>`;

test("panel keeps existing and prospective members separate and includes the cutoff date", () => {
  const xml = `<rss>${item}${item}${item.replace(">a<", ">b<").replace("22 Dec", "21 Dec")}</rss>`;
  const rows = diaryQueue(xml, diarySources[0], skills, "2026-12-22");
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].members, ["guest"]);
  assert.deepEqual(rows[0].candidates, ["Casey Hill"]);
  assert.equal(rows[0].transcript, "https://rss.flightcast.com/transcripts/test.vtt");
});

test("replays, partial names, host mentions and unsafe transcript links never nominate guests", () => {
  const xml = `<rss>${item.replace("Jo Jay and", "Most Replayed Moment: Steven Bartlett and Jo Jayne and")
    .replace("rss.flightcast.com", "example.org").replace(/<pubDate>.*?<\/pubDate>/, "")}</rss>`;
  const [row] = diaryQueue(xml, diarySources[0], skills, "2026-12-22");
  assert.equal(row.date, "UNKNOWN");
  assert.equal(row.format, "possible excerpt");
  assert.equal(row.transcript, undefined);
  assert.deepEqual(row.candidates, []);
  assert.deepEqual(row.members, []);
});

test("partial outage preserves channel results and surfaces the failure", async () => {
  const [feed, channel] = await scanDiary(skills, "", async url => url === diarySources[0].url
    ? new Response("", { status: 503 })
    : new Response('<feed><entry><id>x</id><title>Jo Jones</title><link href="https://youtube.com/shorts/test"/></entry></feed>'));
  assert.match(feed.error, /503/);
  assert.deepEqual(channel.rows[0].members, ["guest"]);
  assert.equal(channel.rows[0].format, "possible excerpt");
});
