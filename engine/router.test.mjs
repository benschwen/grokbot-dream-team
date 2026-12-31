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

test("cold-start routes keep their playbook, lead and full working order", () => {
  for (const [task, book, lead, order] of [
    ["Nobody answers when leads call", "followup", "cardone", ["kennedy", "belfort", "cardone"]],
    ["Write a short-form video script for a roofing company", "short-form", "garyvee", ["garyvee", "godin", "brunson", "maverick"]],
    ["They say we're too expensive", "pricing", "hormozi", ["michalowicz", "hormozi", "kennedy"]],
  ]) {
    const result = desk(task);
    assert.equal(result.playbook.id, book);
    assert.equal(result.primary, lead);
    assert.deepEqual(result.ordered, order);
  }
});

test("grand slam offer leads with Hormozi", () => {
  const decision = desk("Write a grand slam offer and a guarantee");
  assert.equal(decision.primary, "hormozi");
  assert.ok(decision.ordered.includes("hormozi"));
  assert.ok(decision.ordered.indexOf("godin") < decision.ordered.indexOf("hormozi"));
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
  assert.equal(decision.primary, "goldratt");
  assert.deepEqual(decision.ordered, ["torres", "chen", "goldratt", "michalowicz", "hormozi"]);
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

test("targeted routes explain each pick and cover required stages in pipeline order", () => {
  for (const task of ["Do the work", "Write a sales letter", "Build a webinar funnel", "Call inbound leads"]) {
    const decision = desk(task);
    assert.ok(decision.ok);
    assert.ok(decision.ordered.length >= 2 && decision.ordered.length <= catalog.skills.length);
    assert.deepEqual(decision.ordered, catalog.pipeline.filter((id) => decision.ordered.includes(id)));
    for (const id of decision.ordered) {
      const why = decision.why[id];
      assert.equal(why.score, decision.scores[id]);
      assert.deepEqual(why.keywordHits, decision.hits[id]);
      assert.ok(why.stage && why.picked.length);
      assert.deepEqual(why.stats, decision.records[id]);
      assert.ok(why.handoffTo.every((next) => decision.ordered.indexOf(next) > decision.ordered.indexOf(id)));
    }
    const requiredStages = catalog.playbooks.find((book) => book.id === decision.playbook?.id)?.stages || [];
    assert.ok(requiredStages.every((stage) => decision.ordered.some((id) => decision.why[id].stage === stage)));
  }
  const task = "Make a short-form video";
  assert.deepEqual(desk(task), desk(task));
  assert.deepEqual(desk(task).ordered.slice(0, 2), ["garyvee", "godin"]);
});

test("full team is limited by catalog membership, including a new member", () => {
  const added = { ...catalog.skills[0], id: "example", pipelineOrder: 11 };
  const custom = { ...catalog, skills: [...catalog.skills, added] };
  const decision = routeTask(custom, "Use the whole team", hydrate(custom, emptyOverlay()));
  assert.equal(decision.ordered.length, custom.skills.length);
  assert.ok(decision.ordered.includes(added.id));
  assert.deepEqual(decision.why[added.id].picked, ["full-team"]);
});

test("new specialists cover the expanded revenue lifecycle", () => {
  for (const [task, specialist, book] of [
    ["Plan customer interviews to validate demand", "torres", "discovery"],
    ["Review cash flow and job profitability", "michalowicz", "economics"],
    ["Investigate cohort retention and user activation", "chen", "activation"],
    ["Explain our competitive alternatives", "dunford", null],
    ["Find the fulfillment bottleneck and improve throughput", "goldratt", "operations"],
    ["Improve team accountability and leadership", "lencioni", "leadership"],
    ["Negotiate contract terms and counteroffer", "voss", "negotiation"],
  ]) {
    const decision = desk(task);
    assert.ok(decision.ordered.includes(specialist), task);
    if (book) assert.equal(decision.playbook?.id, book);
    const learning = hydrate(catalog, emptyOverlay());
    const brief = composeBrief(catalog, attachLessons(decision, learning), task);
    const section = brief.sections.find((section) => section.id === specialist);
    assert.notDeepEqual(section.artifact, section.moves);
    assert.ok(section.artifact.some((line) => line.includes(task)));
    assert.ok(!brief.prompt.includes(section.artifact[0]));
  }
  assert.equal(desk("Run the full team").ordered.length, catalog.skills.length);
});

test("AI agency specialists take their own tasks", () => {
  for (const [task, specialist, book] of [
    ["Set up AI agents to run my company departments", "isenberg", "operations"],
    ["How do I get my first AI agency client", "saraev", null],
  ]) {
    const decision = desk(task);
    assert.ok(decision.ordered.includes(specialist), task);
    if (book) assert.equal(decision.playbook?.id, book);
  }
});

test("interviews include named guests without redirecting customer discovery", () => {
  const panel = desk("Diary of a CEO podcast interview with Alex Hormozi, Chris Voss and Gary Vee");
  assert.equal(panel.primary, "bartlett");
  assert.equal(panel.ordered[0], "bartlett");
  for (const id of ["hormozi", "voss", "garyvee"]) {
    assert.ok(panel.why[id].picked.includes("named-guest"));
  }
  assert.deepEqual(desk("Prepare podcast questions for a founder").ordered, ["bartlett", "godin"]);
  assert.equal(desk("Plan a customer interview").primary, "torres");
});

test("Priestley qualifies a release while discovery and pricing keep their leads", () => {
  const task = "Should we open a waitlist before launching our next cohort?";
  const decision = desk(task);
  assert.equal(decision.playbook.id, "prelaunch");
  assert.equal(decision.primary, "priestley");
  assert.deepEqual(decision.ordered, ["priestley", "hormozi"]);
  const brief = composeBrief(catalog, decision, task);
  assert.equal(brief.sections[0].artifact[0], "PRELAUNCH DEMAND TEST");
  assert.equal(desk("How do we test demand before we build?").primary, "priestley");
  assert.equal(desk("Plan a customer interview").primary, "torres");
  assert.equal(desk("Should I change my offer or pricing?").primary, "hormozi");
});

test("Bartlett leads a Priestley interview even with the abbreviated show name", () => {
  const decision = desk("DOAC with Daniel Priestley");
  assert.equal(decision.primary, "bartlett");
  assert.deepEqual(decision.ordered, ["bartlett", "priestley"]);
  assert.deepEqual(desk("Diary of a CEO with Daniel Priestley and Alex Hormozi").ordered,
    ["bartlett", "priestley", "hormozi"]);
});

test("Koerner tests a territory without taking over SEO, discovery or waitlists", () => {
  const task = "Which city should we test first for a stump grinding business?";
  const decision = desk(task);
  assert.equal(decision.playbook.id, "local-test");
  assert.equal(decision.primary, "koerner");
  assert.deepEqual(decision.ordered, ["koerner", "torres"]);
  assert.equal(composeBrief(catalog, decision, task).sections[0].artifact[0], "LOCAL MARKET TEST");
  assert.equal(desk("Validate a local service business idea").primary, "koerner");
  assert.equal(desk("Improve local SEO").primary, "godin");
  assert.equal(desk("Plan a customer interview").primary, "torres");
  assert.equal(desk("Should we open a waitlist?").primary, "priestley");
  assert.deepEqual(desk("DOAC with Chris Koerner and Daniel Priestley").ordered,
    ["bartlett", "koerner", "priestley"]);
});

test("Adley leads organic reach comparisons and keeps the buyer action visible", () => {
  for (const task of [
    "Get more views on Instagram Reels for a roofing company and measure qualified inquiries",
    "Our Reels get views but no leads",
    "Ask Adley how to grow my brand on Instagram",
    "Grow our brand on social media",
  ]) {
    const decision = desk(task);
    assert.equal(decision.playbook.id, "brand-reach");
    assert.equal(decision.primary, "adley");
    assert.equal(decision.ordered[0], "adley");
    const worksheet = composeBrief(catalog, decision, task).sections[0].artifact;
    assert.equal(worksheet[0], "ORGANIC BRAND REACH");
    assert.match(worksheet.join(" "), /qualified inquiries/);
  }
});

test("Adley can be a guest while Bartlett hosts and Garyvee keeps channel planning", () => {
  const interview = desk("Prepare a Diary of a CEO interview with Adley Kinsman");
  assert.equal(interview.primary, "bartlett");
  assert.ok(interview.ordered.includes("adley"));
  assert.equal(desk("Plan a content calendar for Instagram").primary, "garyvee");
});
