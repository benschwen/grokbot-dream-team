// @ts-nocheck
import { hasTerm } from "./match.mjs";

/** Phrases beat single words. Longer single words beat short ones. */
export function signalWeight(term) {
  const needle = String(term || "").trim();
  if (!needle) return 0;
  if (needle.includes(" ")) return 3;
  return 1 + Math.floor(needle.length / 10);
}

export function matchPlaybooks(playbooks, text) {
  const ranked = [];
  for (const playbook of playbooks || []) {
    const matched = [];
    let weight = 0;
    for (const term of playbook.signals || []) {
      if (!hasTerm(text, term)) continue;
      matched.push(term);
      weight += signalWeight(term);
    }
    if (!matched.length) continue;
    ranked.push({ playbook, matched, weight });
  }
  ranked.sort((a, b) => b.weight - a.weight || String(a.playbook.id).localeCompare(b.playbook.id));
  return ranked;
}

/**
 * When two playbooks tie, prefer the one whose lead member
 * actually matches the words in the task.
 */
export function choosePlaybook(ranked, leadTrigger) {
  if (!ranked.length) return null;
  const top = ranked[0].weight;
  const tied = ranked.filter((item) => item.weight === top);
  if (tied.length === 1 || typeof leadTrigger !== "function") return tied[0].playbook;
  tied.sort((a, b) => leadTrigger(b.playbook) - leadTrigger(a.playbook) || String(a.playbook.id).localeCompare(b.playbook.id));
  return tied[0].playbook;
}
