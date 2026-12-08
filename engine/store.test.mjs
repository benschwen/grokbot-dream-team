import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { catalog } from "../catalog.mjs";
import { dataPaths, ensureMigrated, readEvents, replay } from "./store.mjs";

test("a v1 state.json is imported into the event log", () => {
  const home = mkdtempSync(join(tmpdir(), "dt-migrate-"));
  mkdirSync(join(home, "learning"));
  writeFileSync(
    join(home, "learning", "state.json"),
    JSON.stringify({
      intentBias: { "offer:hormozi": 0.35 },
      pairStats: {},
      lessons: [{ id: "keep-me", kind: "outcome", learned: true, text: "kept" }],
      outcomes: [
        {
          at: "2026-01-01T00:00:00.000Z",
          task: "Write a grand slam offer",
          win: true,
          revenue: 100,
          skills: ["hormozi"],
          teacher: "hormozi",
          note: "The guarantee closed it.",
          intents: ["offer"],
        },
      ],
    }),
  );
  const paths = dataPaths(home);
  assert.equal(ensureMigrated(paths), true);
  const events = readEvents(paths.events);
  assert.equal(events.length, 1);
  assert.equal(events[0].kind, "outcome");
  assert.deepEqual(events[0].members, ["hormozi"]);
  assert.deepEqual(events[0].taskTypes, ["offer"]);
  const state = replay(catalog, events);
  assert.ok(state.intentBias["offer:hormozi"] > 0);
  assert.ok(state.outcomes.some((outcome) => outcome.win && outcome.members.includes("hormozi")));
});

test("an empty event log does not wipe a state file that already has outcomes", () => {
  const home = mkdtempSync(join(tmpdir(), "dt-empty-log-"));
  mkdirSync(join(home, "learning"));
  writeFileSync(join(home, "learning", "events.jsonl"), "");
  writeFileSync(
    join(home, "learning", "state.json"),
    JSON.stringify({
      outcomes: [
        {
          at: "2026-02-01T00:00:00.000Z",
          task: "Follow up these inbound leads",
          win: false,
          revenue: 0,
          skills: ["cardone"],
          note: "Nobody called.",
          intents: ["followup"],
        },
      ],
    }),
  );
  const paths = dataPaths(home);
  assert.equal(ensureMigrated(paths), true);
  const events = readEvents(paths.events);
  assert.equal(events[0].kind, "miss");
  assert.equal(events[0].members[0], "cardone");
});
