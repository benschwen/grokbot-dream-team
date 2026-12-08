import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

function write(path, body) {
  const temp = `${path}.${process.pid}.tmp`;
  writeFileSync(temp, body);
  renameSync(temp, path);
}

export function applyRuleEdit(catalog, rule) {
  const { edit, member, taskType } = rule;
  if (!edit) return;
  if (!catalog.root || !/^[a-z][a-z0-9-]+$/.test(member) || !/^[a-z][a-z0-9-]+$/.test(taskType)
    || !catalog.skills.some(({ id }) => id === member) || !catalog.intents.some(({ id }) => id === taskType)) {
    throw new Error("A rule edit requires a registered member and task type.");
  }
  const file = join(catalog.root, "skills", member, "member.json");
  const raw = JSON.parse(readFileSync(file, "utf8"));
  const prior = raw.priors?.[taskType] ?? 0;
  if (prior !== edit.from && prior !== edit.to) throw new Error("The member prior changed since this rule was proposed. Reevaluate the rule.");
  if (prior !== edit.to) {
    raw.priors = { ...raw.priors, [taskType]: edit.to };
    write(file, JSON.stringify(raw, null, 2) + "\n");
  }

  const changelog = join(catalog.root, "CHANGELOG.md");
  let body;
  try {
    body = readFileSync(changelog, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    body = "# Changelog\n\n## Learning rules\n";
  }
  const entry = `- ${member}: ${taskType} routing prior changed from ${edit.from} to ${edit.to}.\n`;
  if (!body.includes(entry)) write(changelog, body.trimEnd() + "\n" + entry);
}
