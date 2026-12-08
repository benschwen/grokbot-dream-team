import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { catalog } from "../catalog.mjs";
import { applyFeedback, hydrate, emptyOverlay } from "./learn.mjs";
import { dataPaths, ensureMigrated, readEvents, rebuildLearning, replay } from "./store.mjs";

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

test("replay keeps a later suggestion after an earlier rule was resolved", () => {
  const events = [
    {
      kind: "miss",
      id: "a",
      at: "2026-03-01T00:00:00.000Z",
      task: "Write a cold email to shop owners",
      win: false,
      revenue: 0,
      members: ["kennedy"],
      note: "First miss.",
      taskTypes: ["cold-email"],
      lead: "kennedy",
    },
    { kind: "rule", action: "accept", ruleId: "rule-a", at: "2026-03-02T00:00:00.000Z" },
    {
      kind: "miss",
      id: "b",
      at: "2026-03-03T00:00:00.000Z",
      task: "Write a cold email to shop owners",
      win: false,
      revenue: 0,
      members: ["kennedy"],
      note: "Second miss.",
      taskTypes: ["cold-email"],
      lead: "kennedy",
    },
  ];
  const state = replay(catalog, events);
  assert.deepEqual(state.pendingRules.map((rule) => rule.id), ["rule-b"]);
});

test("learn rebuild imports a v1 log before it rewrites the snapshot", () => {
  const home = mkdtempSync(join(tmpdir(), "dt-rebuild-"));
  mkdirSync(join(home, "learning"));
  writeFileSync(join(home, "learning", "events.jsonl"), "");
  writeFileSync(
    join(home, "learning", "state.json"),
    JSON.stringify({
      outcomes: [
        {
          at: "2026-04-01T00:00:00.000Z",
          task: "Write a grand slam offer",
          win: true,
          revenue: 50,
          skills: ["hormozi"],
          note: "The guarantee closed it.",
          intents: ["offer"],
        },
      ],
    }),
  );
  const { events } = rebuildLearning(catalog, dataPaths(home, { adapter: "files", publicEvents: join(home, "public.jsonl") }));
  assert.equal(events.length, 1);
  const overlay = JSON.parse(readFileSync(join(home, "learning", "state.json"), "utf8"));
  assert.equal(overlay.outcomes.length, 1);
  assert.equal(overlay.outcomes[0].members[0], "hormozi");
  assert.equal(overlay.outcomes[0].task, "Write a grand slam offer");
});

test("a partial attribution does not suggest a rule against someone who was not on the job", () => {
  const learning = hydrate(catalog, emptyOverlay());
  const result = applyFeedback(catalog, learning, {
    task: "Write a cold email to shop owners",
    win: false,
    revenue: 0,
    note: "No replies.",
    skills: ["godin"],
  });
  assert.equal(result.suggestion.member, "godin");
  assert.equal(result.event.lead, "godin");
  const explicit = applyFeedback(catalog, learning, {
    task: "Write a cold email to shop owners",
    win: false,
    revenue: 0,
    note: "No replies.",
    skills: ["godin"],
    lead: "kennedy",
    explicitLead: true,
  });
  assert.equal(explicit.suggestion.member, "kennedy");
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
