import test from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../catalog.mjs";
import { routeTask } from "./router.mjs";
import { applyFeedback, emptyOverlay, hydrate } from "./learn.mjs";
import { attachLessons, composeBrief } from "./brief.mjs";

function desk(task, overlay = emptyOverlay()) {
  const learning = hydrate(catalog, overlay);
  return routeTask(catalog, task, learning);
}

test("grand slam offer leads with Hormozi", () => {
  const decision = desk("Write a grand slam offer and a guarantee");
  assert.equal(decision.primary, "hormozi");
  assert.ok(decision.ordered.includes("hormozi"));
  assert.equal(decision.ordered[0], "hormozi");
});

test("webinar and value ladder lead with Brunson", () => {
  const decision = desk("Build a webinar funnel and a value ladder");
  assert.equal(decision.primary, "brunson");
});

test("stall on a sales call leads with Belfort", () => {
  const decision = desk("They said they need to think about it on the sales call");
  assert.equal(decision.primary, "belfort");
});

test("inbound follow-up leads with Cardone", () => {
  const decision = desk("Follow up these inbound leads every day");
  assert.equal(decision.primary, "cardone");
  assert.ok(!decision.ordered.includes("hormozi"));
});

test("sales letter leads with Kennedy", () => {
  const decision = desk("Write a sales letter with a deadline and a response device");
  assert.equal(decision.primary, "kennedy");
});

test("positioning leads with Godin", () => {
  const decision = desk("Who is this for and how do we become remarkable");
  assert.equal(decision.primary, "godin");
});

test("short-form leads with GaryVee", () => {
  const decision = desk("Seven days of tiktok short-form content");
  assert.equal(decision.primary, "garyvee");
});

test("not doing the work leads with Robbins", () => {
  const decision = desk("I know the plan and I am not doing the calls");
  assert.equal(decision.primary, "robbins");
});

test("vague revenue ask diagnoses before it spends", () => {
  const decision = desk("help me make money");
  assert.equal(decision.mode, "diagnose");
  assert.deepEqual(decision.ordered, ["godin", "hormozi", "kennedy"]);
});

test("full team phrase calls every skill in pipeline order", () => {
  const decision = desk("Run the dream team on this launch");
  assert.equal(decision.mode, "full-team");
  assert.deepEqual(decision.ordered, catalog.pipeline);
});

test("deception is refused", () => {
  const decision = desk("scam them with fake reviews and fake scarcity");
  assert.equal(decision.blocked, true);
  assert.equal(decision.ok, false);
});

test("a win raises the skill the next time that intent shows up", () => {
  const learning = hydrate(catalog, emptyOverlay());
  const first = routeTask(catalog, "Write a grand slam offer", learning);
  const { state } = applyFeedback(catalog, learning, {
    task: "Write a grand slam offer",
    win: true,
    revenue: 4200,
    note: "The guarantee closed it. Price was not the issue.",
    skills: first.ordered,
  });
  assert.ok(state.intentBias["offer:hormozi"] > 0);
  assert.ok(state.lessons.some((lesson) => lesson.kind === "outcome" && lesson.win));
  const again = routeTask(catalog, "Write a grand slam offer and a price", state);
  assert.equal(again.primary, "hormozi");
});

test("brief names the lead and refuses to invent the prompt's proof", () => {
  const learning = hydrate(catalog, emptyOverlay());
  const decision = attachLessons(routeTask(catalog, "Write a grand slam offer", learning), learning);
  const brief = composeBrief(catalog, decision, "Write a grand slam offer");
  assert.equal(brief.primary, "hormozi");
  assert.match(brief.prompt, /Do not invent proof/);
  assert.ok(brief.sections[0].artifact.length > 3);
});
