import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { catalog } from "../catalog.mjs";
import { dataPaths, loadLearning, persistFeedback, persistInsight, rebuildLearning, resolveRule } from "./store.mjs";
import { sqliteAvailable, withStore } from "./storage.mjs";

function tempHome(t, adapter) {
  const home = mkdtempSync(join(tmpdir(), "desk-storage-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  return dataPaths(home, { adapter, publicEvents: join(home, "public.jsonl") });
}

for (const adapter of ["files", "sqlite"]) {
  test(`${adapter} reads and writes state, imports legacy data once, and rebuilds`, {
    skip: adapter === "sqlite" && !sqliteAvailable,
  }, (t) => {
    const paths = tempHome(t, adapter);
    mkdirSync(join(paths.root, "learning"));
    writeFileSync(paths.state, JSON.stringify({ outcomes: [{
      at: "2026-01-01T00:00:00.000Z", id: "older",
      task: "Write a cold email", win: true, members: ["kennedy"], taskTypes: ["cold-email"],
    }] }));
    const miss = persistFeedback(catalog, { task: "Write a cold email", win: false, note: "No replies." }, paths);
    assert.equal(miss.state.outcomes.length, 2);
    assert.ok(resolveRule(catalog, miss.suggestion.id, "accept", paths).ok);
    persistInsight(catalog, { member: "kennedy", text: "Track replies by segment." }, paths);
    const result = rebuildLearning(catalog, paths);
    assert.equal(result.path, adapter === "sqlite" ? paths.database : paths.state);
    assert.deepEqual(result.state.outcomes.map(({ id }) => id), ["older", miss.event.id]);
    assert.equal(result.state.acceptedRules.length, 1);
    assert.equal(result.state.insights.length, 1);
    withStore(paths, (store) => {
      assert.equal(store.query({ taskType: "cold-email" }).length, 2);
      store.put("example", { exists: true });
      assert.deepEqual(store.get("example"), { exists: true });
      store.appendEvent({ id: "timing", kind: "invocation", at: new Date().toISOString(), fn: "report", ms: 1, ok: true });
      assert.equal(store.query({ kind: "invocation" })[0].id, "timing");
    });
  });
}

test("two SQLite writers append 500 events each without loss", { skip: !sqliteAvailable }, async (t) => {
  const paths = tempHome(t, "sqlite");
  const script = `
    import { dataPaths } from "./engine/store.mjs";
    import { withStore } from "./engine/storage.mjs";
    withStore(dataPaths(process.env.DREAM_TEAM_HOME, { adapter: "sqlite" }), (store) => {
      for (let i = 0; i < 500; i++) {
        store.appendEvent({ id: process.argv[1] + "-" + i, kind: "sample", taskTypes: ["offer", "pricing"] });
      }
    });
  `;
  const worker = (id) => new Promise((resolve, reject) => {
    const env = { ...process.env, DREAM_TEAM_HOME: paths.root, DREAM_TEAM_STORE: "sqlite" };
    const child = spawn(process.execPath, ["--input-type=module", "-e", script, id], { env });
    let errors = "";
    child.stderr.setEncoding("utf8").on("data", (chunk) => { errors += chunk; });
    child.once("error", reject);
    child.once("close", (code) => code === 0 ? resolve() : reject(new Error(errors)));
  });
  await Promise.all([worker("a"), worker("b")]);
  withStore(paths, (store) => {
    const events = store.query({ kind: "sample", taskType: "pricing" });
    assert.equal(events.length, 1000);
    assert.equal(new Set(events.map(({ id }) => id)).size, 1000);
  });
});

test("SQLite replay cache updates after writes, public changes, and catalog changes", { skip: !sqliteAvailable }, (t) => {
  const paths = tempHome(t, "sqlite");
  const first = persistFeedback(catalog, {
    task: "Write a cold email", win: true, note: "A generic result.", skills: ["kennedy"],
  }, paths);
  const cached = rebuildLearning(catalog, paths);
  assert.equal(cached.state.outcomes.length, 1);
  withStore(paths, (store) => {
    const cache = store.get("replay-cache");
    assert.ok(cache?.fingerprint);
    cache.state.outcomes = [];
    store.put("replay-cache", cache);
  });
  assert.equal(rebuildLearning(catalog, paths).state.outcomes.length, 1);

  persistInsight(catalog, { member: "kennedy", text: "New insight." }, paths);
  assert.equal(rebuildLearning(catalog, paths).state.insights.length, 1);
  const editedCatalog = structuredClone(catalog);
  editedCatalog.doctrine.push({ id: "new-doctrine", kind: "doctrine", teaches: ["kennedy"], text: "New doctrine." });
  assert.ok(rebuildLearning(editedCatalog, paths).state.lessons.some((lesson) => lesson.id === "new-doctrine"));

  const oldFingerprint = withStore(paths, (store) => store.get("replay-cache").fingerprint);
  writeFileSync(paths.publicEvents, JSON.stringify({
    id: "public-test", kind: "outcome", public: true, win: true,
    at: "2026-01-01T00:00:00.000Z", taskTypes: ["cold-email"], members: ["kennedy"],
  }) + "\n");
  assert.equal(loadLearning(catalog, paths).outcomes.length, 2);
  assert.equal(withStore(paths, (store) => store.get("replay-cache").fingerprint), oldFingerprint,
    "A redacted event needing fresh routing should bypass the deterministic cache");
  const rebuilt = rebuildLearning(catalog, paths);
  assert.equal(rebuilt.state.outcomes.length, 2);
  assert.ok(rebuilt.state.outcomes.some((outcome) => outcome.id === first.event.id));
});
