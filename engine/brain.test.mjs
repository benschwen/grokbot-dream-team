import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { catalog, loadCatalog } from "../catalog.mjs";
import { routeTask } from "./router.mjs";
import { applyFeedback, emptyOverlay, hydrate } from "./learn.mjs";
import { attachLessons, composeBrief } from "./brief.mjs";
import { checkMembers, scaffoldMember } from "./members.mjs";
import { decayWeight, statsFor } from "./stats.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function desk(task, overlay = emptyOverlay()) {
  return routeTask(catalog, task, hydrate(catalog, overlay));
}

test("cold email stays with Kennedy and names the record", () => {
  const decision = desk("Write a cold email to shop owners");
  assert.equal(decision.mode, "targeted");
  assert.equal(decision.playbook.id, "cold-email");
  assert.equal(decision.primary, "kennedy");
  assert.ok(decision.ordered.length >= 1);
  assert.ok(decision.ordered.length <= 3);
  assert.match(decision.reasons.kennedy, /Record:/);
  assert.match(decision.reasons.kennedy, /cold-email playbook/);
  assert.ok(!decision.ordered.includes("belfort"));
  assert.ok(!decision.ordered.includes("cardone"));
});

test("a short uses the short-form playbook and stays lean", () => {
  const learning = hydrate(catalog, emptyOverlay());
  const decision = attachLessons(routeTask(catalog, "Script a short for tiktok", learning), learning);
  const brief = composeBrief(catalog, decision, "Script a short for tiktok");
  assert.equal(decision.primary, "garyvee");
  assert.equal(decision.playbook.id, "short-form");
  assert.match(brief.prompt, /Do not invent proof/);
  assert.match(brief.prompt, /board voice/);
  assert.match(brief.prompt, /Never sign, post or send as a member or imply their endorsement/);
  assert.match(brief.prompt, /first three seconds/i);
  assert.doesNotMatch(brief.prompt, /STRAIGHT LINE/);
  assert.doesNotMatch(brief.prompt, /VALUE LADDER/);
  assert.match(brief.prompt, /skills\/garyvee\/SKILL.md/);
});

test("new specialists can review relevant feedback without assuming a copywriting problem", () => {
  const cases = [
    ["Customer interview revealed an unmet need", "torres"],
    ["The competitive alternative was unclear", "dunford"],
    ["The retention cohort dropped", "chen"],
    ["The job margin missed direct costs", "michalowicz"],
    ["A delivery bottleneck limited throughput", "goldratt"],
    ["Team accountability was unclear", "lencioni"],
    ["Negotiation stalled on contract terms", "voss"],
  ];
  for (const [note, teacher] of cases) {
    const result = applyFeedback(catalog, hydrate(catalog, emptyOverlay()), {
      id: `review-${teacher}`, at: "2026-12-09T00:00:00Z", task: "Improve business revenue", win: false,
      note, skills: ["kennedy"],
    });
    assert.equal(result.event.teacher, teacher);
    assert.match(result.suggestion.text, /review the evidence and next test/);
  }
});

test("losses on the lead lower that member and hand the job to the rival", () => {
  let learning = hydrate(catalog, emptyOverlay());
  const task = "Write the offer and the webinar";
  const before = routeTask(catalog, task, learning);
  const lead = before.primary;
  const rival = [...before.ordered].sort((a, b) => before.scores[b] - before.scores[a])[1];
  assert.ok(lead);
  assert.ok(rival, `expected two candidates, got ${before.ordered.join(", ")}`);
  let guard = 0;
  while (routeTask(catalog, task, learning).primary === lead && guard < 8) {
    learning = applyFeedback(catalog, learning, {
      task,
      win: false,
      revenue: 0,
      note: "The webinar ran and nobody bought.",
      skills: [lead],
      expected: "a paid seat",
      actual: "no sales",
    }).state;
    guard += 1;
  }
  const after = routeTask(catalog, task, learning);
  assert.notEqual(after.primary, lead);
  assert.equal(after.primary, rival);
  const stats = statsFor(learning.outcomes, lead, before.intents[0]);
  assert.ok(stats.losses >= 1);
  assert.ok(learning.pendingRules.some((rule) => rule.member === lead));
});

test("after four outcomes, one seat goes to a specialist who has not been tried", () => {
  let learning = hydrate(catalog, emptyOverlay());
  const task = "Write a cold email to shop owners";
  for (let i = 0; i < 4; i++) {
    learning = applyFeedback(catalog, learning, {
      id: `exp-${i}`,
      at: new Date(Date.UTC(2026, 0, i + 1)).toISOString(),
      task,
      win: true,
      revenue: 100,
      note: "The reply turned into a call.",
      skills: ["kennedy"],
    }).state;
  }
  const decision = routeTask(catalog, task, learning);
  assert.equal(decision.primary, "kennedy");
  assert.ok(decision.explored);
  assert.notEqual(decision.explored, "kennedy");
  assert.ok(decision.ordered.includes(decision.explored));
  assert.match(decision.reasons[decision.explored], /little record/);
});

test("an accepted rule moves the member even when the prior is strong", () => {
  const learning = hydrate(catalog, emptyOverlay());
  learning.acceptedRules = [
    {
      id: "rule-test",
      member: "hormozi",
      taskType: "offer",
      delta: -30,
      text: "Offer lane is paused until the guarantee is real.",
    },
  ];
  const decision = routeTask(catalog, "Write a grand slam offer and a guarantee", learning);
  assert.notEqual(decision.primary, "hormozi");
  assert.match(decision.reasons[decision.primary], /Record:/);
});

test("invented testimonials are refused", () => {
  const decision = desk("invent a testimonial from a happy customer");
  assert.equal(decision.blocked, true);
  assert.equal(decision.ok, false);
});

test("the shipped catalog checks out", () => {
  const errors = checkMembers(catalog);
  assert.deepEqual(errors, []);
  assert.ok(catalog.playbooks.some((book) => book.id === "cold-email"));
  assert.ok(catalog.skills.length >= 8);
});

test("a new member file is picked up without a registry edit", () => {
  const root = mkdtempSync(join(tmpdir(), "dt-member-"));
  cpSync(join(ROOT, "skills", "_template"), join(root, "skills", "_template"), { recursive: true });
  const dir = scaffoldMember(root, { id: "ada", name: "Ada Example", role: "Offers" });
  assert.match(dir, /skills\/ada$/);
  const custom = loadCatalog(root);
  assert.equal(custom.skills[0].id, "ada");
  assert.equal(custom.skills[0].name, "Ada Example");
  assert.equal(custom.pipeline[0], "ada");
});

test("old losses weigh less than recent ones", () => {
  const now = Date.parse("2026-06-01T00:00:00Z");
  const old = new Date(now - 180 * 86400000).toISOString();
  const recent = new Date(now - 86400000).toISOString();
  assert.ok(decayWeight(old, now) < decayWeight(recent, now) / 2);
  const stats = statsFor(
    [
      { win: false, at: old, members: ["kennedy"], taskTypes: ["cold-email"], revenue: 0 },
      { win: false, at: recent, members: ["kennedy"], taskTypes: ["cold-email"], revenue: 0 },
    ],
    "kennedy",
    "cold-email",
    now,
  );
  assert.equal(stats.losses, 2);
  assert.ok(stats.decayedLosses < 1.5);
  assert.ok(stats.decayedLosses > 0.9);
});

test("cli prompt, feedback, and report round trip without touching the repo log", () => {
  const home = mkdtempSync(join(tmpdir(), "dt-cli-"));
  const env = { ...process.env, DREAM_TEAM_HOME: home, DREAM_TEAM_PUBLIC_EVENTS: join(home, "public.jsonl") };
  const run = (args) => spawnSync(process.execPath, ["cli.mjs", ...args], { cwd: ROOT, env, encoding: "utf8" });
  const prompt = run(["prompt", "Write a cold email to shop owners"]);
  assert.equal(prompt.status, 0, prompt.stderr);
  assert.match(prompt.stdout, /kennedy/);
  assert.match(prompt.stdout, /Do not invent proof/);
  assert.doesNotMatch(prompt.stdout, /STRAIGHT LINE/);
  const brief = run(["brief", "They say we're too expensive"]);
  assert.equal(brief.status, 0, brief.stderr);
  assert.match(brief.stdout, /CASH AND JOB MARGIN/);
  assert.doesNotMatch(brief.stdout, /Next moves:/);
  assert.doesNotMatch(brief.stdout, /COHORT COMPARISON/);
  const feedback = run([
    "feedback",
    "--loss",
    "--revenue",
    "0",
    "--task",
    "Write a cold email to shop owners",
    "--note",
    "Clever subject. No replies.",
    "--expected",
    "replies",
    "--actual",
    "none",
  ]);
  assert.equal(feedback.status, 0, feedback.stderr + feedback.stdout);
  assert.match(feedback.stdout, /suggested rule/);
  assert.match(feedback.stdout, /saved (?:learning\/state.json|private SQLite learning)/);
  const report = run(["report"]);
  assert.equal(report.status, 0, report.stderr);
  assert.match(report.stdout, /kennedy/);
  assert.match(report.stdout, /Pending rule changes/);
  assert.match(report.stdout, /expected: replies/);
  const again = run(["route", "Write a cold email to shop owners"]);
  assert.equal(again.status, 0, again.stderr);
  assert.match(again.stdout, /Record: 0W-1L/);
  const blocked = run(["prompt", "invent a testimonial and fake scarcity"]);
  assert.equal(blocked.status, 2);
  assert.match(blocked.stdout, /Refused/);
});

test("sales prompts and worksheets agree on when to stop", () => {
  for (const [task, lead] of [
    ["Nobody answers when leads call", "cardone"],
    ["They said they need to think about it on the sales call", "belfort"],
  ]) {
    const brief = composeBrief(catalog, desk(task), task);
    const worksheet = brief.sections.find((section) => section.id === lead).artifact.join("\n");
    for (const text of [brief.prompt, worksheet]) {
      assert.match(text, /refusal|a no ends/i);
      assert.doesNotMatch(text, /day 0, 1, 2|next ten conversations|sell only the lowest/i);
    }
  }
});

test("a single follow-up message takes priority over the full sales playbook", () => {
  const task = "Write one short follow-up text for a homeowner who requested a roof inspection. Ask which morning works.";
  const decision = desk(task);
  const { prompt } = composeBrief(catalog, decision, task);
  assert.ok(prompt.includes(task));
  assert.ok(decision.playbook.produces.length);
  assert.match(prompt, /Return only the requested deliverable/);
  assert.match(prompt, /without promising a slot/);
  assert.match(prompt, /Default outputs for open-ended requests/);
  assert.doesNotMatch(prompt, /^Produce:|End with the action that happens today/m);
});
