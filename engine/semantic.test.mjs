import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { catalog, invoke } from "../index.mjs";
import { detectIntents, routeTask } from "./router.mjs";
import { semanticIndex } from "./semantic.mjs";
import { dataPaths } from "./store.mjs";
import { sqliteAvailable, withStore } from "./storage.mjs";

test("board cues and research never enter the routing corpus", (t) => {
  const root = mkdtempSync(join(tmpdir(), "desk-corpus-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const member = { id: "test", file: "SKILL.md", research: "RESEARCH.md" };
  const index = () => semanticIndex({ root, skills: [member] });
  const file = join(root, member.file);
  writeFileSync(file, "# Role\n## Procedure\nCompare alternatives.\n## Output\nDecision.");
  const before = index();
  writeFileSync(file, "# Role\n## Procedure\nCompare alternatives.\n## At the board\nInternal cue.\n### Detail\nHistory.\n## Output\nDecision.");
  writeFileSync(join(root, member.research), "Evidence goes here.");
  assert.equal(index().signature, before.signature);
  writeFileSync(file, "# Role\n## Procedure\nChanged procedure.");
  assert.notEqual(index().signature, before.signature);
});

test("unanswered phone paraphrases reach follow-up and sales without a keyword match", () => {
  for (const task of ["nobody answers when leads call", "my phones ring and nobody answers"]) {
    assert.deepEqual(detectIntents(catalog, task), []);
    const result = routeTask(catalog, task);
    assert.equal(result.playbook.id, "followup");
    assert.equal(result.primary, "cardone");
    for (const id of ["cardone", "belfort"]) {
      assert.deepEqual(result.why[id].keywordHits, []);
      assert.ok(result.why[id].semantic.text);
    }
  }
});

for (const adapter of ["files", "sqlite"]) {
  test(`semantic reindex and search on ${adapter}`, { skip: adapter === "sqlite" && !sqliteAvailable }, (t) => {
    const home = mkdtempSync(join(tmpdir(), "desk-semantic-"));
    t.after(() => rmSync(home, { recursive: true, force: true }));
    const paths = dataPaths(home, { adapter });
    const ctx = { paths };
    const index = invoke("embed.reindex", {}, ctx);
    assert.ok(index.ok, index.message);
    assert.equal(index.data.provider, "local");
    assert.ok(index.data.chunks > 25);
    const search = invoke("search.semantic", { task: "Customers keep reaching voicemail", limit: 4 }, ctx);
    assert.ok(search.ok, search.message);
    assert.ok(search.data.some((result) => result.ownerId === "followup" || result.ownerId === "cardone"));
    withStore(paths, (store) => assert.equal(store.query({ kind: "invocation" }).length, 2));
  });
}

test("a member from member.new can take a route without a registry change", (t) => {
  const root = mkdtempSync(join(tmpdir(), "desk-new-member-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const directory of ["skills", "playbooks", "protocol"]) {
    cpSync(join(catalog.root, directory), join(root, directory), { recursive: true });
  }
  const ctx = { root, paths: dataPaths(root, { adapter: "files" }) };
  const created = invoke("member.new", { id: "example", name: 'Ada "Demo"', role: "Specialist" }, ctx);
  assert.ok(created.ok, created.message);
  const file = join(created.data.dir, "member.json");
  const member = JSON.parse(readFileSync(file, "utf8"));
  assert.deepEqual(member.sources, ["skills/example/RESEARCH.md"]);
  const skill = readFileSync(join(created.data.dir, "SKILL.md"), "utf8");
  const notes = readFileSync(join(created.data.dir, "RESEARCH.md"), "utf8");
  assert.match(skill, /## At the board/);
  assert.match(notes, /Last checked: UNKNOWN/);
  assert.match(notes, /## Research log/);
  assert.match(notes, /NO UPDATE/);
  assert.match(notes, /SUPERSEDED BY/);
  assert.doesNotMatch(skill + notes, /\{\{/);
  member.triggers = [{ term: "unique example specialty", w: 15 }];
  writeFileSync(file, JSON.stringify(member));
  const checked = invoke("member.check", {}, ctx);
  assert.deepEqual(checked.data.errors, []);
  const run = invoke("route", { task: "Use the unique example specialty" }, ctx);
  assert.ok(run.ok, run.message);
  assert.ok(run.data.decision.ordered.includes("example"));
  const section = run.data.brief.sections.find(({ id }) => id === "example");
  assert.equal(section.hasWorksheet, false);
  assert.deepEqual(section.artifact, member.moves);
  writeFileSync(join(created.data.dir, "RESEARCH.md"), notes.replace("## Evidence", "## Evidence\n\n### incomplete"));
  const invalid = invoke("member.check", {}, ctx);
  assert.ok(invalid.data.errors.some((error) => /example: incomplete: expected one short blockquote/.test(error)));
});
