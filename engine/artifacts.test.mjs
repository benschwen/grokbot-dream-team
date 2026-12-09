import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { catalog, invoke } from "../index.mjs";
import { publicLearning } from "./public-learning.mjs";
import { dataPaths } from "./store.mjs";
import { sqliteAvailable } from "./storage.mjs";

function settings(t, adapter) {
  const home = mkdtempSync(join(tmpdir(), "desk-tracking-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const paths = dataPaths(home, { adapter });
  paths.publicEvents = join(home, "public.jsonl");
  return { paths, clock: () => new Date("2026-12-08T12:34:56Z") };
}

function track(ctx, task = "Write a short-form video", overrides = {}) {
  const result = invoke("track", { kind: "post", platform: "video", task, expect: "views=1000", ...overrides }, ctx);
  assert.ok(result.ok, result.message);
  return result.data.artifact;
}

for (const adapter of ["files", "sqlite"]) {
  test(`tracking and final measurement are replayable on ${adapter}`, {
    skip: adapter === "sqlite" && !sqliteAvailable,
  }, (t) => {
    const ctx = settings(t, adapter);
    const artifact = track(ctx);
    assert.equal(invoke("measure", { id: artifact.id, actual: "clicks=270" }, ctx).ok, false);
    assert.equal(invoke("measure", { id: artifact.id, actual: "views=750" }, ctx).data.artifact.status, "pending");
    const args = { id: artifact.id, actual: "views=230", note: "A different opening could hold attention." };
    const measured = invoke("measure", args, ctx);
    assert.ok(measured.ok, measured.message);
    assert.equal(measured.data.artifact.status, "loss");
    assert.equal(measured.data.feedback.expected, "views=1000");
    assert.deepEqual(measured.data.feedback.members, artifact.members);
    assert.equal(measured.data.feedback.suggestion.member, "garyvee");
    assert.equal(measured.data.feedback.suggestion.edit.to, 0.90);
    assert.ok(invoke("measure", args, ctx).data.repeated);
    assert.equal(invoke("measure", { ...args, actual: "views=231" }, ctx).ok, false);
    const rebuild = invoke("learn.rebuild", {}, ctx);
    assert.ok(rebuild.ok, rebuild.message);
    assert.equal(rebuild.data.state.outcomes.length, 1);
    assert.ok(rebuild.data.state.lessons.some((lesson) => lesson.win === false));
    assert.equal(rebuild.data.state.pendingRules[0].member, "garyvee");

    assert.equal(invoke("export.public", {}, ctx).data.events, 1);
    const { jsonl } = invoke("export.public", {}, ctx).data;
    writeFileSync(ctx.paths.publicEvents, jsonl);
    assert.equal(invoke("learn.rebuild", {}, ctx).data.state.outcomes.length, 1);
  });
}

test("three attributed wins propose a prior change that can be accepted in the member card", (t) => {
  const ctx = settings(t, "files");
  const root = ctx.paths.root;
  for (const directory of ["skills", "playbooks", "protocol"]) {
    cpSync(join(catalog.root, directory), join(root, directory), { recursive: true });
  }
  ctx.root = root;
  for (let run = 0; run < 3; run++) {
    const { id } = track(ctx, "Write a short-form video", { members: ["garyvee"] });
    assert.equal(invoke("measure", { id, actual: "views=1000" }, ctx).data.artifact.status, "win");
  }
  const pending = invoke("rules.list", {}, ctx).data;
  assert.equal(pending.length, 1);
  assert.equal(pending[0].streak, 3);
  assert.equal(pending[0].edit.to, 1);
  assert.equal(invoke("rules.auto", {}, ctx).data.accepted.length, 0);
  const accepted = invoke("rules.auto", { threshold: 0.75 }, ctx);
  assert.ok(accepted.ok, accepted.message);
  const updated = JSON.parse(readFileSync(join(root, "skills/garyvee/member.json"), "utf8"));
  assert.equal(updated.priors["short-form"], 1);
  assert.match(readFileSync(join(root, "CHANGELOG.md"), "utf8"), /garyvee: short-form routing prior/);
  assert.deepEqual(invoke("rules.list", {}, ctx).data, []);
  const { id } = track(ctx, "Write a short-form video", { members: ["garyvee"] });
  assert.equal(invoke("measure", { id, actual: "views=230" }, ctx).data.feedback.suggestion.streak, 1);
});

test("public export strips private tasks, contacts, URLs, timestamps, revenue, and arbitrary fields", (t) => {
  const ctx = settings(t, "files");
  const note = "Private Contact at contact@example.com, +1 (888) 555-0199, paid $87,002 at https://example.com/private.";
  const draft = { task: `Write a short-form video for ${note}`, note, expected: note, actual: note };
  const outcome = invoke("feedback", { ...draft, win: true, revenue: 87002 }, ctx);
  assert.ok(outcome.ok, outcome.message);
  assert.equal(invoke("track", { kind: "post", platform: "video", task: "Make fake reviews", expect: "views=10" }, ctx).code, "REFUSED");
  const { jsonl } = invoke("export.public", {}, ctx).data;
  const row = JSON.parse(jsonl);
  assert.deepEqual(Object.keys(row).sort(), ["at", "id", "kind", "members", "public", "taskTypes", "win"]);
  assert.match(row.id, /^public-[a-f0-9]{64}$/);
  assert.match(row.at, /^\d{4}-\d{2}-01T00:00:00\.000Z$/);
  assert.doesNotMatch(jsonl, /Private Contact|@|\+1|555-0199|87,?002|\$|https?:|12:34:56/);
  const hostile = { ...outcome.data.event, id: note, taskTypes: ["short-form", note], members: ["garyvee", note] };
  assert.deepEqual(publicLearning(catalog, [hostile])[0].members, ["garyvee"]);
  const cli = execFileSync(process.execPath, ["cli.mjs", "export", "--public"], {
    env: { ...process.env, DREAM_TEAM_HOME: ctx.paths.root, DREAM_TEAM_STORE: "files", DREAM_TEAM_PUBLIC_EVENTS: ctx.paths.publicEvents },
    encoding: "utf8",
  });
  assert.equal(cli, jsonl);
});

test("lower-is-better metrics wait for their evaluation time", (t) => {
  const ctx = settings(t, "sqlite");
  if (!sqliteAvailable) return t.skip("SQLite unavailable");
  let now = new Date("2026-12-08T12:00:00Z");
  ctx.clock = () => now;
  const ambiguous = invoke("track", { task: "Write a short-form video", kind: "post", platform: "youtube",
    expect: "cost=10", evaluateAt: "2026-12-09T12:00:00" }, ctx);
  assert.equal(ambiguous.ok, false);
  assert.match(ambiguous.message, /timezone/);
  const artifact = track(ctx, "Write a short-form video", {
    expect: "cost=10", direction: "lower", evaluateAt: "2026-12-09T12:00:00Z",
  });
  const before = invoke("measure", { id: artifact.id, actual: "cost=30" }, ctx);
  assert.equal(before.ok, false);
  assert.match(before.message, /scheduled/);
  now = new Date("2026-12-09T12:00:00Z");
  const neutral = invoke("measure", { id: artifact.id, actual: "cost=15" }, ctx);
  assert.equal(neutral.data.artifact.status, "pending");
  const result = invoke("measure", { id: artifact.id, actual: "cost=25" }, ctx);
  assert.equal(result.data.artifact.status, "loss");
  assert.match(result.data.feedback.note, /missed the loss threshold/);
  assert.equal(invoke("learn.rebuild", {}, ctx).data.state.outcomes.length, 1);
  const winner = track(ctx, "Write a short-form video", { expect: "cost=10", direction: "lower" });
  assert.equal(invoke("measure", { id: winner.id, actual: "cost=8" }, ctx).data.artifact.status, "win");
});

test("concurrent identical measurements record one outcome in SQLite", { skip: !sqliteAvailable }, async (t) => {
  const ctx = settings(t, "sqlite");
  const artifact = track(ctx);
  const worker = `
    import { invoke } from "./index.mjs";
    const result = invoke("measure", { id: process.argv[1], actual: "views=230" });
    if (!result.ok) throw new Error(result.message);
    process.stdout.write(JSON.stringify(result.data));
  `;
  const run = () => new Promise((resolve, reject) => {
    const processHandle = spawn(process.execPath, ["--input-type=module", "-e", worker, artifact.id], {
      env: { ...process.env, DREAM_TEAM_HOME: ctx.paths.root, DREAM_TEAM_STORE: "sqlite",
        DREAM_TEAM_PUBLIC_EVENTS: ctx.paths.publicEvents },
    });
    let output = "";
    let errors = "";
    processHandle.stdout.setEncoding("utf8").on("data", (chunk) => { output += chunk; });
    processHandle.stderr.setEncoding("utf8").on("data", (chunk) => { errors += chunk; });
    processHandle.once("error", reject);
    processHandle.once("close", (code) => {
      if (code !== 0) reject(new Error(errors));
      else resolve(JSON.parse(output));
    });
  });
  const results = await Promise.all([run(), run()]);
  assert.deepEqual(results.map((row) => row.repeated).sort(), [false, true]);
  assert.equal(invoke("learn.rebuild", {}, ctx).data.state.outcomes.length, 1);
});
