import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { catalog } from "../catalog.mjs";
import { checkResearch } from "./research.mjs";

// Structural fixture using the project's README heading, with no personal attribution.
const template = readFileSync(join(catalog.root, "skills/_template/RESEARCH.md"), "utf8");
const url = "https://github.com/benschwen/grokbot-dream-team/blob/96c5022bf792e86996aa57a4ac783c61bdb44015/README.md";
const record = `### initial

CURRENT | POSITION | [2026-12-09](${url}) | README heading

> Dream Team desk

Identify the project.`;
const updated = `- 2026-12-09 | UPDATED | Checked [heading](${url}) for initial.`;
const quiet = `- 2026-12-10 | NO UPDATE | Rechecked [heading](${url}).`;
const ledger = template.replace("Last checked: UNKNOWN", "Last checked: 2026-12-10")
  .replace("## Research log", `${record}\n\n## Research log\n\n${updated}\n${quiet}`);
const skill = "[basis](RESEARCH.md#initial)";

test("empty ledgers and dated no-update runs are valid, stale or reordered checks fail", () => {
  assert.deepEqual(checkResearch("", template), []);
  assert.deepEqual(checkResearch(skill, ledger), []);
  assert.deepEqual(checkResearch("", template.replace("Last checked: UNKNOWN", "Last checked: 2026-12-10") + quiet), []);
  for (const broken of [ledger.replace(quiet, ""), ledger.replace(updated, quiet + "\n" + updated), ledger.replace(quiet, "- 2026-12-10 | NO UPDATE | unchecked")]) {
    assert.ok(checkResearch(skill, broken).length);
  }
});

test("evidence needs a real calendar date, URL, context, quote and interpretation", () => {
  for (const edit of [
    record.replace("2026-12-09", "2026-02-30"), record.replace(url, "UNKNOWN"),
    record.replace("README heading", ""), record.replace("> Dream Team desk", ""),
    record.replace("> Dream Team desk", "> UNKNOWN"), record.replace("Identify the project.", ""),
    record + "\n\n" + record,
  ]) assert.ok(checkResearch(skill, ledger.replace(record, edit)).length, edit);
});

test("only current non-claim evidence can inform a skill, with forward supersession", () => {
  const replaced = record.replace("CURRENT", "SUPERSEDED BY revised");
  const revision = record.replace("initial", "revised");
  const next = ledger.replace(record, replaced + "\n\n" + revision);
  assert.deepEqual(checkResearch(skill.replace("initial", "revised"), next), []);
  const claim = ledger.replace(record, record.replace("POSITION", "CLAIM"));
  const doubtful = ledger.replace(record, record.replace("CURRENT", "UNVERIFIED"));
  for (const invalid of [next, claim, doubtful]) {
    assert.match(checkResearch(skill, invalid).join(" "), /unusable skill reference/);
  }
  for (const broken of [ledger.replace(record, replaced), next.replace(revision, revision.replace("CURRENT", "SUPERSEDED BY initial"))]) {
    assert.match(checkResearch("", broken).join(" "), /invalid successor/);
  }
});
