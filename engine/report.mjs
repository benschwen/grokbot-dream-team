// @ts-nocheck
import { statsFor, winRate } from "./stats.mjs";

function money(n) {
  return `$${Math.round(Number(n) || 0)}`;
}

function rate(stats) {
  const value = winRate(stats);
  if (value === null) return "—";
  return `${Math.round(value * 100)}%`;
}

function record(stats) {
  return `${stats.wins}W-${stats.losses}L  ${rate(stats)}  ${money(stats.revenue)}`;
}

/**
 * Plain-text board for a human or a daily agent:
 * who is winning, who is missing, and what is waiting on a decision.
 */
export function buildReport(catalog, state, rules = []) {
  const outcomes = state?.outcomes || [];
  const lines = [];
  lines.push("Dream Team report");
  lines.push(`${outcomes.length} outcome${outcomes.length === 1 ? "" : "s"} in the log.`);
  lines.push("");

  const members = (catalog.skills || []).map((skill) => ({
    skill,
    stats: statsFor(outcomes, skill.id, null),
  }));
  members.sort((a, b) => b.stats.revenue - a.stats.revenue || b.stats.wins - a.stats.wins || (a.skill.pipelineOrder ?? 0) - (b.skill.pipelineOrder ?? 0));

  lines.push("Members");
  if (!outcomes.length) {
    lines.push("  No outcomes yet. Routing is on priors and the words in the task.");
  }
  for (const row of members) {
    const best = bestType(catalog, outcomes, row.skill.id);
    const where = best ? `  best ${best.id} ${best.stats.wins}W-${best.stats.losses}L` : "";
    lines.push(`  ${row.skill.id.padEnd(10)} ${record(row.stats)}${where}`);
  }

  const pairs = [];
  for (const skill of catalog.skills || []) {
    for (const intent of catalog.intents || []) {
      const stats = statsFor(outcomes, skill.id, intent.id);
      if (stats.trials < 2) continue;
      pairs.push({ skill, intent, stats });
    }
  }
  pairs.sort((a, b) => winRate(a.stats) - winRate(b.stats) || b.stats.losses - a.stats.losses);
  lines.push("");
  lines.push("Bottom of the board (2 or more tries)");
  if (!pairs.length) lines.push("  None yet.");
  for (const row of pairs.slice(0, 5)) {
    lines.push(`  ${row.skill.id} on ${row.intent.id}  ${record(row.stats)}`);
  }

  lines.push("");
  lines.push("Pending rule changes");
  const pending = state?.pendingRules || [];
  if (!pending.length) lines.push("  None.");
  for (const rule of pending) {
    lines.push(`  ${rule.id}  ${rule.taskType}  ${rule.member}  ${rule.delta}`);
    lines.push(`    ${rule.text}`);
    lines.push(`    accept: node cli.mjs rules accept ${rule.id}`);
  }

  lines.push("");
  lines.push("Accepted rules");
  if (!rules.length) lines.push("  None.");
  for (const rule of rules) {
    lines.push(`  ${rule.id}  ${rule.taskType}  ${rule.member}  ${rule.delta}`);
  }

  const misses = outcomes.filter((outcome) => !outcome.win).slice(-5).reverse();
  lines.push("");
  lines.push("Recent misses");
  if (!misses.length) lines.push("  None.");
  for (const miss of misses) {
    const types = (miss.taskTypes || miss.intents || []).join(", ") || "general";
    lines.push(`  [${types}] ${miss.task}`);
    if (miss.expected || miss.actual) lines.push(`    expected: ${miss.expected || "—"}`);
    if (miss.actual) lines.push(`    actual: ${miss.actual}`);
    if (miss.note) lines.push(`    note: ${miss.note}`);
  }

  lines.push("");
  lines.push("Patterns");
  const groups = new Map();
  for (const miss of outcomes.filter((outcome) => !outcome.win)) {
    const type = (miss.taskTypes || miss.intents || [])[0] || "general";
    const key = `${type}`;
    const group = groups.get(key) || { type, count: 0, note: miss.note || miss.actual || "" };
    group.count += 1;
    group.note = miss.note || miss.actual || group.note;
    groups.set(key, group);
  }
  const patterns = [...groups.values()].filter((group) => group.count >= 2);
  if (!patterns.length) lines.push("  None yet. A pattern is the same task type missed twice.");
  for (const group of patterns) {
    lines.push(`  ${group.type} missed ${group.count} times. Last note: ${group.note || "—"}`);
  }

  const insights = (state?.insights || []).slice(-5).reverse();
  lines.push("");
  lines.push("Member insights");
  if (!insights.length) lines.push("  None. Add one with: node cli.mjs insight --member <id> --note \"...\"");
  for (const insight of insights) {
    const where = insight.taskType ? ` (${insight.taskType})` : "";
    lines.push(`  ${insight.member}${where}: ${insight.text}`);
  }

  lines.push("");
  lines.push("Untried specialties (prior, no outcomes)");
  const untried = [];
  for (const skill of catalog.skills || []) {
    for (const [taskType, prior] of Object.entries(skill.priors || {})) {
      if (prior < 0.7) continue;
      const stats = statsFor(outcomes, skill.id, taskType);
      if (stats.trials > 0) continue;
      untried.push({ id: skill.id, taskType, prior });
    }
  }
  untried.sort((a, b) => b.prior - a.prior || a.id.localeCompare(b.id));
  if (!untried.length) lines.push("  Every declared specialty has at least one outcome.");
  for (const row of untried) {
    lines.push(`  ${row.id} on ${row.taskType}  prior ${row.prior.toFixed(2)}`);
  }

  lines.push("");
  lines.push("Record an outcome: node cli.mjs feedback --win|--loss --revenue <n> --task \"<task>\" --note \"<what happened>\"");
  return lines.join("\n");
}

function bestType(catalog, outcomes, memberId) {
  let best = null;
  for (const intent of catalog.intents || []) {
    const stats = statsFor(outcomes, memberId, intent.id);
    if (!stats.trials) continue;
    if (!best || stats.trials > best.stats.trials || (stats.trials === best.stats.trials && stats.revenue > best.stats.revenue)) {
      best = { id: intent.id, stats };
    }
  }
  return best;
}
