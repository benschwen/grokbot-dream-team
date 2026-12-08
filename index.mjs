// @ts-nocheck
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { catalog } from "./catalog.mjs";
import { routeTask } from "./engine/router.mjs";
import { attachLessons, composeBrief } from "./engine/brief.mjs";
import { applyFeedback, emptyOverlay, hydrate, toOverlay } from "./engine/learn.mjs";
import {
  dataPaths,
  loadLearning,
  loadRules,
  persistFeedback,
  persistInsight,
  resolveRule,
  saveLearning,
} from "./engine/store.mjs";

export { catalog, routeTask, composeBrief, applyFeedback, hydrate, emptyOverlay, toOverlay, dataPaths, saveLearning };

export function loadOverlay(path = dataPaths().state) {
  const paths = dataPaths();
  if (path === paths.state) return toOverlay(loadLearning(catalog, paths));
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return emptyOverlay();
  }
}

export function saveOverlay(overlay, path = dataPaths().state) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(overlay, null, 2) + "\n");
}

export const STATE_PATH = dataPaths().state;

export function desk(task, overlay, paths = dataPaths()) {
  const learning = hydrate(catalog, overlay ?? toOverlay(loadLearning(catalog, paths)));
  learning.acceptedRules = overlay !== undefined ? overlay.acceptedRules || [] : loadRules(paths.rules).rules;
  const decision = attachLessons(routeTask(catalog, task, learning), learning);
  const brief = composeBrief(catalog, decision, task);
  return { decision, brief, prompt: brief.prompt || "", learning };
}

export function record(outcome, overlay, paths = dataPaths()) {
  if (overlay === undefined) {
    const result = persistFeedback(catalog, outcome, paths);
    return { ...result, overlay: toOverlay(result.state) };
  }
  const learning = hydrate(catalog, overlay);
  learning.acceptedRules = overlay.acceptedRules || [];
  const result = applyFeedback(catalog, learning, outcome);
  return { ...result, overlay: toOverlay(result.state) };
}

/** Single call other bots should use. */
export function handle(input = {}) {
  const task = input.task || "";
  const paths = input.paths || (input.home ? dataPaths(input.home) : dataPaths());
  const overlay = input.overlay;
  if (input.mode === "feedback") {
    const outcome = {
      task,
      win: Boolean(input.win),
      revenue: input.revenue,
      note: input.note || "",
      skills: input.skills,
      expected: input.expected,
      actual: input.actual,
      lead: input.lead,
      explicitLead: Boolean(input.lead),
    };
    if (overlay === undefined && input.persist === false) {
      const learning = loadLearning(catalog, paths);
      const result = applyFeedback(catalog, learning, outcome);
      return { ...result, overlay: toOverlay(result.state) };
    }
    if (overlay === undefined) return record(outcome, undefined, paths);
    return record(outcome, overlay, paths);
  }
  if (input.mode === "insight") {
    return persistInsight(
      catalog,
      { member: input.member, taskType: input.taskType, text: input.note || input.text || "" },
      paths,
    );
  }
  if (input.mode === "rule") return resolveRule(catalog, input.id, input.action || "accept", paths);
  const packed = desk(task, overlay, paths);
  if (input.mode === "route") return { decision: packed.decision, learning: packed.learning };
  return packed;
}

export function learningState(paths = dataPaths()) {
  return loadLearning(catalog, paths);
}

export function acceptedRules(paths = dataPaths()) {
  return loadRules(paths.rules).rules;
}
