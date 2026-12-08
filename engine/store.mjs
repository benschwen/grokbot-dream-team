// @ts-nocheck
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { applyFeedback, addInsight, emptyOverlay, hydrate, toOverlay } from "./learn.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export function dataPaths(root = process.env.DREAM_TEAM_HOME || ROOT) {
  return {
    root,
    state: join(root, "learning", "state.json"),
    events: join(root, "learning", "events.jsonl"),
    rules: join(root, "learning", "rules.json"),
  };
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n");
  renameSync(tmp, path);
}

export function readJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    if (error && error.code === "ENOENT") return fallback;
    throw error;
  }
}

export function readEvents(path) {
  if (!existsSync(path)) return [];
  const raw = readFileSync(path, "utf8");
  const events = [];
  const lines = raw.split(/\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    try {
      events.push(JSON.parse(line));
    } catch {
      throw new Error(`learning event line ${i + 1} is not valid JSON (${path})`);
    }
  }
  return events;
}

export function appendEvent(path, event) {
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, JSON.stringify(event) + "\n");
}

export function loadRules(path) {
  const file = readJson(path, { rules: [] });
  return { rules: Array.isArray(file?.rules) ? file.rules : [] };
}

export function saveRules(path, rules) {
  writeJson(path, { rules });
}

function eventFromLegacy(outcome, index) {
  const win = Boolean(outcome.win);
  const event = {
    kind: win ? "outcome" : "miss",
    id: outcome.id || `legacy-${index + 1}`,
    at: outcome.at || new Date(0).toISOString(),
    task: outcome.task,
    win,
    revenue: Number(outcome.revenue) || 0,
    members: outcome.members || outcome.skills || [],
    skills: outcome.skills || outcome.members || [],
    teacher: outcome.teacher,
    note: outcome.note || "",
    taskTypes: outcome.taskTypes || outcome.intents || [],
    intents: outcome.intents || outcome.taskTypes || [],
    lead: outcome.lead || (outcome.skills || outcome.members || [])[0],
  };
  if (!win) {
    event.expected = outcome.expected || "A result you could collect on from the members who ran this.";
    event.actual = outcome.actual || outcome.note || "It underperformed.";
  }
  return event;
}

function writeEvents(path, events) {
  mkdirSync(dirname(path), { recursive: true });
  const body = events.map((event) => JSON.stringify(event)).join("\n");
  writeFileSync(path, body ? `${body}\n` : "");
}

/**
 * events.jsonl is the source of truth.
 * If it is missing, or empty while state.json still has the old log, import those outcomes.
 * An empty log must not wipe a state file that already remembers something.
 */
export function ensureMigrated(paths) {
  const overlay = readJson(paths.state, emptyOverlay());
  const legacy = (overlay.outcomes || []).map(eventFromLegacy);
  if (!existsSync(paths.events)) {
    writeEvents(paths.events, legacy);
    return legacy.length > 0;
  }
  const existing = readEvents(paths.events);
  const imported = existing.some((event) => event.kind === "outcome" || event.kind === "miss");
  if (!imported && legacy.length) {
    writeEvents(paths.events, legacy);
    return true;
  }
  return false;
}

export function replay(catalog, events) {
  let state = hydrate(catalog, emptyOverlay());
  const closed = new Set();
  for (const event of events) {
    if (event.kind === "rule") {
      if (event.ruleId) {
        closed.add(event.ruleId);
        state.pendingRules = (state.pendingRules || []).filter((rule) => rule.id !== event.ruleId);
      }
      continue;
    }
    if (event.kind === "insight") {
      state = addInsight(state, event).state;
      continue;
    }
    if (event.kind === "outcome" || event.kind === "miss") {
      state = applyFeedback(catalog, state, {
        id: event.id,
        at: event.at,
        task: event.task,
        win: event.kind === "miss" ? false : Boolean(event.win),
        revenue: event.revenue,
        note: event.note || "",
        skills: event.members || event.skills,
        teacher: event.teacher,
        taskTypes: event.taskTypes || event.intents,
        expected: event.expected,
        actual: event.actual,
        lead: event.lead,
      }).state;
    }
  }
  state.pendingRules = (state.pendingRules || []).filter((rule) => !closed.has(rule.id));
  return state;
}

export function loadLearning(catalog, paths = dataPaths()) {
  ensureMigrated(paths);
  const events = readEvents(paths.events);
  const overlay = readJson(paths.state, emptyOverlay());
  const outcomeEvents = events.filter((event) => event.kind === "outcome" || event.kind === "miss");
  let state;
  if (outcomeEvents.length !== (overlay.outcomes || []).length) {
    state = replay(catalog, events);
    writeJson(paths.state, toOverlay(state));
  } else {
    state = hydrate(catalog, overlay);
  }
  state.acceptedRules = loadRules(paths.rules).rules;
  return state;
}

export function saveLearning(state, paths = dataPaths()) {
  writeJson(paths.state, toOverlay(state));
}

export function persistFeedback(catalog, outcome, paths = dataPaths()) {
  const current = loadLearning(catalog, paths);
  const result = applyFeedback(catalog, current, outcome);
  appendEvent(paths.events, result.event);
  saveLearning(result.state, paths);
  return result;
}

export function persistInsight(catalog, insight, paths = dataPaths()) {
  const current = loadLearning(catalog, paths);
  const result = addInsight(current, insight);
  appendEvent(paths.events, result.event);
  saveLearning(result.state, paths);
  return result;
}

/** Repair the snapshot from the log. Migrate a v1 state before reading, so an empty log cannot wipe it. */
export function rebuildLearning(catalog, paths = dataPaths()) {
  ensureMigrated(paths);
  const events = readEvents(paths.events);
  const state = replay(catalog, events);
  saveLearning(state, paths);
  return { state, events };
}

export function resolveRule(catalog, id, action, paths = dataPaths()) {
  const state = loadLearning(catalog, paths);
  const pending = (state.pendingRules || []).find((rule) => rule.id === id);
  if (!pending) return { ok: false, error: `No pending rule ${id}` };
  if (action === "accept") {
    const rules = loadRules(paths.rules).rules.filter((rule) => rule.id !== id);
    rules.push({ ...pending, status: "accepted", acceptedAt: new Date().toISOString() });
    saveRules(paths.rules, rules);
  }
  state.pendingRules = state.pendingRules.filter((rule) => rule.id !== id);
  appendEvent(paths.events, { kind: "rule", action, ruleId: id, at: new Date().toISOString() });
  saveLearning(state, paths);
  return { ok: true, rule: pending, action };
}

export { writeJson };
