// @ts-nocheck
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { catalog } from "./catalog.mjs";
import { routeTask } from "./engine/router.mjs";
import { attachLessons, composeBrief } from "./engine/brief.mjs";
import { applyFeedback, emptyOverlay, hydrate, toOverlay } from "./engine/learn.mjs";

const ROOT = dirname(fileURLToPath(import.meta.url));
export const STATE_PATH = join(ROOT, "learning", "state.json");

export { catalog, routeTask, composeBrief, applyFeedback, hydrate, emptyOverlay, toOverlay };

export function loadOverlay(path = STATE_PATH) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return emptyOverlay();
  }
}

export function saveOverlay(overlay, path = STATE_PATH) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(overlay, null, 2) + "\n");
}

export function desk(task, overlay) {
  const learning = hydrate(catalog, overlay ?? loadOverlay());
  const decision = attachLessons(routeTask(catalog, task, learning), learning);
  const brief = composeBrief(catalog, decision, task);
  return { decision, brief, prompt: brief.prompt || "", learning };
}

export function record(outcome, overlay) {
  const learning = hydrate(catalog, overlay ?? loadOverlay());
  const result = applyFeedback(catalog, learning, outcome);
  const nextOverlay = toOverlay(result.state);
  return { ...result, overlay: nextOverlay };
}

/** Single call other bots should use. */
export function handle(input) {
  const task = input?.task || "";
  const overlay = input?.overlay;
  if (input?.mode === "feedback") {
    const saved = record(
      {
        task,
        win: Boolean(input.win),
        revenue: input.revenue,
        note: input.note || "",
        skills: input.skills,
      },
      overlay,
    );
    if (input.persist !== false && overlay === undefined) saveOverlay(saved.overlay);
    return saved;
  }
  const packed = desk(task, overlay);
  if (input?.mode === "route") {
    return { decision: packed.decision, learning: packed.learning };
  }
  return packed;
}
