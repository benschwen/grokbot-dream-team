// @ts-nocheck
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { catalog } from "../catalog.mjs";
import { semanticIndex } from "./semantic.mjs";
import { blockedTask, REFUSAL } from "./ethics.mjs";
import { routeTask } from "./router.mjs";
import { attachLessons, composeBrief } from "./brief.mjs";
import { applyFeedback, emptyOverlay, hydrate, toOverlay } from "./learn.mjs";
import {
  dataPaths,
  loadLearning,
  learningOperation,
  persistFeedback,
  persistInsight,
  resolveRule,
  saveLearning,
} from "./store.mjs";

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

export function desk(task, overlay, paths = dataPaths(), currentCatalog = catalog) {
  const learning = overlay === undefined ? loadLearning(currentCatalog, paths) : hydrate(currentCatalog, overlay);
  if (overlay === undefined) learningOperation(paths, (store) => semanticIndex(currentCatalog, { store }));
  const decision = attachLessons(routeTask(currentCatalog, task, learning), learning);
  const brief = composeBrief(currentCatalog, decision, task);
  return { decision, brief, prompt: brief.prompt || "", learning };
}

export function record(outcome, overlay, paths = dataPaths(), currentCatalog = catalog) {
  if (blockedTask(outcome.task, currentCatalog)) return { ok: false, blocked: true, error: REFUSAL };
  if (overlay === undefined) {
    const result = persistFeedback(currentCatalog, outcome, paths);
    return { ...result, overlay: toOverlay(result.state) };
  }
  const learning = hydrate(currentCatalog, overlay);
  learning.acceptedRules = overlay.acceptedRules || [];
  const result = applyFeedback(currentCatalog, learning, outcome);
  return { ...result, overlay: toOverlay(result.state) };
}

/** Single call other bots should use. */
export function handle(input = {}, currentCatalog = catalog) {
  const task = input.task || "";
  const paths = input.paths || (input.home ? dataPaths(input.home) : dataPaths());
  const overlay = input.overlay;
  if (input.mode === "feedback") {
    if (blockedTask(task, currentCatalog)) return { ok: false, blocked: true, error: REFUSAL };
    const outcome = {
      task,
      win: Boolean(input.win),
      at: input.at,
      revenue: input.revenue,
      note: input.note || "",
      skills: input.skills,
      expected: input.expected,
      actual: input.actual,
      lead: input.lead,
      explicitLead: Boolean(input.lead),
    };
    if (overlay === undefined && input.persist === false) {
      const learning = loadLearning(currentCatalog, paths);
      const result = applyFeedback(currentCatalog, learning, outcome);
      return { ...result, overlay: toOverlay(result.state) };
    }
    if (overlay === undefined) return record(outcome, undefined, paths, currentCatalog);
    return record(outcome, overlay, paths, currentCatalog);
  }
  if (input.mode === "insight") {
    return persistInsight(
      currentCatalog,
      { member: input.member, taskType: input.taskType, at: input.at, text: input.note || input.text || "" },
      paths,
    );
  }
  if (input.mode === "rule") return resolveRule(currentCatalog, input.id, input.action || "accept", paths);
  const packed = desk(task, overlay, paths, currentCatalog);
  if (input.mode === "route") return { decision: packed.decision, learning: packed.learning };
  return packed;
}

export function learningState(paths = dataPaths(), currentCatalog = catalog) {
  return loadLearning(currentCatalog, paths);
}

export function acceptedRules(paths = dataPaths(), currentCatalog = catalog) {
  return loadLearning(currentCatalog, paths).acceptedRules;
}
