// @ts-nocheck
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { applyFeedback, addInsight, emptyOverlay, hydrate, toOverlay } from "./learn.mjs";

import { loadRules, readEvents, readJson } from "./storage-files.mjs";
import { feedbackEvent, publicEventId } from "./public-learning.mjs";
import { blockedTask, REFUSAL } from "./ethics.mjs";
import { applyRuleEdit } from "./rule-edits.mjs";
import { withStore } from "./storage.mjs";
export { appendEvent, loadRules, readEvents, readJson, saveRules } from "./storage-files.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPLAY_FILES = ["store.mjs", "learn.mjs", "router.mjs", "stats.mjs", "match.mjs", "playbooks.mjs", "ethics.mjs", "semantic.mjs", "public-learning.mjs"];
const replayVersion = createHash("sha256");
for (const file of REPLAY_FILES) replayVersion.update(readFileSync(join(ROOT, "engine", file)));
const REPLAY_VERSION = replayVersion.digest("hex");

export function dataPaths(root = process.env.DREAM_TEAM_HOME || join(homedir(), ".dream-team"), options = {}) {
  const data = join(root, "data");
  const learning = resolve(root) === resolve(ROOT) ? join(data, "learning") : join(root, "learning");
  return {
    root,
    data,
    state: join(learning, "state.json"),
    events: join(learning, "events.jsonl"),
    rules: join(learning, "rules.json"),
    invocations: join(data, "invocations.jsonl"),
    database: join(data, "desk.db"),
    publicEvents: options.publicEvents ?? process.env.DREAM_TEAM_PUBLIC_EVENTS ?? join(ROOT, "learning", "events.jsonl"),
    adapter: options.adapter,
  };
}

function eventFromLegacy(outcome, index) {
  const win = Boolean(outcome.win);
  const event = {
    kind: win ? "outcome" : "miss",
    id: outcome.id || `legacy-${createHash("sha256").update(JSON.stringify([index, outcome])).digest("hex")}`,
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
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const body = events.map((event) => JSON.stringify(event)).join("\n");
  writeFileSync(path, body ? `${body}\n` : "", { mode: 0o600 });
}

/**
 * events.jsonl is the source of truth.
 * If it is missing, or empty while state.json still has the old log, import those outcomes.
 * An empty log must not wipe a state file that already remembers something.
 */
export function ensureMigrated(paths) {
  const overlay = readJson(paths.state, emptyOverlay());
  const legacy = (overlay.outcomes || []).filter((outcome) => !outcome.public).map(eventFromLegacy);
  if (!existsSync(paths.events)) {
    writeEvents(paths.events, legacy);
    return legacy.length > 0;
  }
  const existing = readEvents(paths.events);
  const imported = existing.map(feedbackEvent).some((event) => event?.kind === "outcome" || event?.kind === "miss");
  if (!imported && legacy.length) {
    writeEvents(paths.events, [...existing, ...legacy]);
    return true;
  }
  return false;
}

export function replay(catalog, events) {
  let state = hydrate(catalog, emptyOverlay());
  const closed = new Set();
  for (const origin of events) {
    const event = feedbackEvent(origin);
    if (!event) continue;
    if (event.kind === "rule") {
      if (event.ruleId) {
        if (event.action === "accept" && event.rule) state.acceptedRules.push(event.rule);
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
        id: eventId(event),
        at: event.at,
        task: event.task,
        win: event.kind === "miss" ? false : Boolean(event.win),
        revenue: event.revenue,
        note: event.note || "",
        members: event.members || event.skills,
        replaying: true,
        tracked: event.tracked,
        public: event.public,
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

function eventId(event) {
  return event.id || createHash("sha256").update(JSON.stringify(event)).digest("hex");
}

function eventsFor(paths, store) {
  const privateEvents = store.query();
  if (!paths.publicEvents) return privateEvents;
  const known = new Set(privateEvents.map(eventId));
  for (const origin of privateEvents) {
    const event = feedbackEvent(origin);
    if (event?.id) known.add(publicEventId(event.id));
  }
  const publicEvents = readEvents(paths.publicEvents).filter((event) => !known.has(eventId(event)));
  return publicEvents.length ? [...publicEvents, ...privateEvents].sort((a, b) =>
    String(a.at || "").localeCompare(String(b.at || ""))) : privateEvents;
}

function initialize(paths, store) {
  if (store.adapter === "files") {
    ensureMigrated(paths);
    return;
  }
  if (store.get("initialized")) return;
  store.transaction(() => {
    if (store.get("initialized")) return;
    const legacyOverlay = readJson(paths.state, emptyOverlay());
    const legacyEvents = readEvents(paths.events);
    if (!legacyEvents.map(feedbackEvent).some((event) => event?.kind === "outcome" || event?.kind === "miss")) {
      legacyEvents.push(...(legacyOverlay.outcomes || []).filter((outcome) => !outcome.public).map(eventFromLegacy));
    }
    for (const event of legacyEvents) store.appendEvent({ ...event, id: eventId(event) });
    if (!legacyEvents.length) store.put("overlay", legacyOverlay);
    store.put("rules", loadRules(paths.rules));
    store.put("initialized", true);
  });
}

function currentLearning(catalog, paths, store, { forceReplay = false } = {}) {
  const events = eventsFor(paths, store);
  // Events with missing timestamps or a legacy task requiring a fresh route may depend on the current clock.
  const cacheable = store.adapter === "sqlite" && events.length > 0 && events.every((origin) => {
    const event = feedbackEvent(origin);
    if (!event || !["outcome", "miss", "insight"].includes(event.kind)) return true;
    if (!event.at || (event.kind === "insight" && !event.id)) return false;
    if ((event.kind === "outcome" || event.kind === "miss")
      && (!event.lead || !event.members?.length || !event.taskTypes?.length)) return false;
    return true;
  });
  let state;
  if (cacheable) {
    const fingerprint = createHash("sha256").update(REPLAY_VERSION).update(JSON.stringify(catalog))
      .update(JSON.stringify(events)).digest("hex");
    const cache = store.get("replay-cache");
    if (!forceReplay && cache?.fingerprint === fingerprint) {
      state = cache.state;
    } else {
      state = replay(catalog, events);
      try {
        store.put("replay-cache", { fingerprint, state });
      } catch {
        // Cache contention must not turn a successful read into a failure.
      }
    }
  } else {
    state = events.length ? replay(catalog, events) : hydrate(catalog, store.get("overlay"));
  }
  const rules = new Map((store.get("rules")?.rules || []).map((rule) => [rule.id, rule]));
  for (const rule of state.acceptedRules) rules.set(rule.id, rule);
  state.acceptedRules = [...rules.values()];
  return { state, events };
}

export function learningOperation(paths, operation) {
  return withStore(paths, (store) => {
    initialize(paths, store);
    return operation(store);
  });
}

export function loadLearning(catalog, paths = dataPaths()) {
  return learningOperation(paths, (store) => currentLearning(catalog, paths, store).state);
}

export function saveLearning(state, paths = dataPaths()) {
  return learningOperation(paths, (store) => store.put("overlay", toOverlay(state)));
}

function saveState(store, state) {
  store.put("overlay", toOverlay(state));
  store.updateIndexes?.(state);
}

export function readLearningEvents(paths = dataPaths()) {
  return learningOperation(paths, (store) => eventsFor(paths, store));
}

export function writeLearning(catalog, paths, operation, options = {}) {
  return learningOperation(paths, (store) => store.transaction(() =>
    operation(store, { ...currentLearning(catalog, paths, store, options), saveState: (state) => saveState(store, state) })));
}

export function persistFeedback(catalog, outcome, paths = dataPaths()) {
  if (blockedTask(outcome.task, catalog)) return { ok: false, blocked: true, error: REFUSAL };
  return writeLearning(catalog, paths, (store, { state }) => {
    const result = applyFeedback(catalog, state, outcome);
    store.appendEvent(result.event);
    saveState(store, result.state);
    return { ...result, adapter: store.adapter };
  });
}

export function persistInsight(catalog, insight, paths = dataPaths()) {
  return writeLearning(catalog, paths, (store, { state }) => {
    const result = addInsight(state, insight);
    store.appendEvent(result.event);
    saveState(store, result.state);
    return result;
  });
}

/** Rebuild derived state and indexes from private history and public JSONL. */
export function rebuildLearning(catalog, paths = dataPaths()) {
  return writeLearning(catalog, paths, (store, { state, events }) => {
    store.indexCatalog?.(catalog);
    store.rebuildArtifacts?.();
    saveState(store, state);
    return { state, events, path: store.adapter === "sqlite" ? paths.database : paths.state };
  }, { forceReplay: true });
}

export function resolveRule(catalog, id, action, paths = dataPaths()) {
  return writeLearning(catalog, paths, (store, { state }) => {
    const pending = (state.pendingRules || []).find((rule) => rule.id === id);
    if (!pending) return { ok: false, error: `No pending rule ${id}` };
    const at = new Date().toISOString();
    const throughOutcome = state.outcomes.findLast((outcome) => !outcome.public
      && outcome.members.includes(pending.member) && outcome.taskTypes.includes(pending.taskType))?.id;
    const rule = action === "accept" ? { ...pending, status: "accepted", acceptedAt: at, throughOutcome } : pending;
    if (action === "accept") applyRuleEdit(catalog, rule);
    store.appendEvent({ id: randomUUID(), kind: "rule", action, ruleId: id, at, rule });
    if (action === "accept") state.acceptedRules.push(rule);
    state.pendingRules = state.pendingRules.filter((item) => item.id !== id);
    saveState(store, state);
    return { ok: true, rule, state };
  });
}
