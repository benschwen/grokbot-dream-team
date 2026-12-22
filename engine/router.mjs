import { createHash } from "node:crypto";
// @ts-nocheck
import { guestIds } from "./guests.mjs";
import { hasTerm } from "./match.mjs";
import { blendScore, emptyStats, formatRecord, LEAD_BONUS, MIN_PRIOR, PRIOR_SCALE, statsFor } from "./stats.mjs";
import { choosePlaybook, matchPlaybooks } from "./playbooks.mjs";

import { semanticIndex, semanticMatches } from "./semantic.mjs";
import { blockedTask, REFUSAL } from "./ethics.mjs";

const FULL_TEAM = [
  "dream team",
  "all eight",
  "all 8",
  "full team",
  "use everyone",
  "entire team",
  "all skills",
  "all members",
  "whole team",
];

const DEFAULT_ROUTING = { minMembers: 2, minScore: 3, scoreRatio: 0.45, epsilon: 0.1, semanticThreshold: 0.24 };
const DEFAULT_WEIGHTS = { keyword: 0.35, semantic: 0.30, prior: 0.15, learned: 0.15, lessons: 0.05 };

export function detectIntents(catalog, text) {
  const found = [];
  for (const intent of catalog.intents || []) {
    if ((intent.terms || []).some((term) => hasTerm(text, term))) found.push(intent.id);
  }
  return found;
}

function lessonDelta(lesson, skillId, text) {
  if (!lesson.teaches?.includes(skillId)) return 0;
  const terms = lesson.whenTerms || [];
  if (terms.length && !terms.some((term) => hasTerm(text, term))) return 0;
  if (lesson.kind === "outcome" && lesson.win === false) return lesson.delta ?? -0.5;
  return lesson.delta ?? 0.4;
}

function triggerScore(skill, text) {
  let score = 0;
  const matched = [];
  for (const trig of skill.triggers || []) {
    if (hasTerm(text, trig.term)) {
      score += Number(trig.w) || 0;
      matched.push(trig.term);
    }
  }
  for (const trig of skill.negative || []) {
    if (hasTerm(text, trig.term)) score -= Number(trig.w) || 0;
  }
  return { score, matched };
}

function bestType(skill, intents, outcomes) {
  if (!intents.length) return { taskType: null, prior: 0, stats: emptyStats() };
  let best = null;
  for (const taskType of intents) {
    const prior = Number(skill.priors?.[taskType] || 0);
    const stats = statsFor(outcomes, skill.id, taskType);
    const rank = prior * 10 + stats.trials;
    if (!best || rank > best.rank) best = { taskType, prior, stats, rank };
  }
  return best;
}

function round(n) {
  return Math.round(n * 100) / 100;
}

function ruleDelta(rules, skillId, intents) {
  let delta = 0;
  const notes = [];
  for (const rule of rules || []) {
    if (rule.member !== skillId) continue;
    if (rule.taskType && !intents.includes(rule.taskType)) continue;
    delta += Number(rule.delta) || 0;
    if (rule.text) notes.push(rule.text);
  }
  return { delta, notes };
}

/**
 * Score every member. Fit (triggers + prior + playbook lead) runs the desk
 * until outcomes exist. Decayed wins, losses, and revenue then pull the score
 * toward the record. Accepted rules apply on top.
 */
export function scoreSkills(catalog, text, learning, playbook, matches = new Map()) {
  const state = learning || { intentBias: {}, lessons: [], outcomes: [], acceptedRules: [] };
  const intents = detectIntents(catalog, text);
  if (!intents.length && playbook) intents.push(...(playbook.taskTypes || [playbook.id]));
  const weights = { ...DEFAULT_WEIGHTS, ...catalog.routing?.weights };
  const outcomes = state.outcomes || [];
  const scores = {};
  const hits = {};
  const parts = {};
  for (const skill of catalog.skills) {
    const trig = triggerScore(skill, text);
    const picked = bestType(skill, intents, outcomes);
    let fit = trig.score;
    if (picked.prior >= MIN_PRIOR) fit += picked.prior * PRIOR_SCALE;
    const isLead = Boolean(playbook && playbook.lead === skill.id);
    if (isLead) fit += LEAD_BONUS;
    const blended = blendScore(fit, picked.stats, picked.prior);
    let bias = 0;
    for (const intent of intents) bias += state.intentBias?.[`${intent}:${skill.id}`] || 0;
    let lessons = 0;
    for (const lesson of state.lessons || []) lessons += lessonDelta(lesson, skill.id, text);
    const rules = ruleDelta(state.acceptedRules, skill.id, intents);
    const semantic = matches.get(skill.id);
    const strength = Math.max(0.1, skill.priorStrength || 4);
    const posterior = (picked.stats.decayedWins + (picked.prior || 0.5) * strength)
      / (picked.stats.decayedWins + picked.stats.decayedLosses + strength);
    const synergy = (playbook?.members || []).filter((id) => id !== skill.id).map((id) => {
      const pair = [id, skill.id].sort().join("+");
      const result = state.pairStats?.[`${picked.taskType}:${pair}`] || state.pairStats?.[pair];
      return result ? (result.wins - result.losses) / (result.wins + result.losses + 4) : 0;
    });
    const pairSynergy = synergy.length ? synergy.reduce((sum, current) => sum + current, 0) / synergy.length : 0;
    const learned = picked.stats.trials ? (posterior - (picked.prior || 0.5)) + pairSynergy * 0.25 : 0;
    const keyword = Math.max(-1, Math.min(1, trig.score / 10));
    const similarity = Math.min(1, (semantic?.score ?? 0) * 1.4);
    const contributions = {
      keyword: 10 * weights.keyword * keyword,
      semantic: 10 * weights.semantic * similarity,
      prior: 10 * weights.prior * picked.prior,
      learned: 10 * weights.learned * learned,
      lessons: 10 * weights.lessons * lessons,
      lead: isLead ? LEAD_BONUS : 0,
      bias,
      rules: rules.delta,
    };
    const score = round(Object.values(contributions).reduce((sum, points) => sum + points, 0));
    scores[skill.id] = score;
    hits[skill.id] = trig.matched;
    parts[skill.id] = {
      trigger: round(trig.score),
      semantic: semantic ? { score: round(semantic.score), chunk: semantic.chunk, text: semantic.text } : null,
      contributions: Object.fromEntries(Object.entries(contributions).map(([key, points]) => [key, round(points)])),
      posterior: round(posterior),
      pairSynergy: round(pairSynergy),
      learned: round(learned),
      prior: picked.prior,
      taskType: picked.taskType,
      fit: round(fit),
      blended: round(blended),
      bias: round(bias),
      lessons: round(lessons),
      rules: round(rules.delta),
      ruleNotes: rules.notes,
      stats: picked.stats,
      isLead,
    };
  }
  return { scores, hits, intents, parts };
}

function warningsFor(text, ordered) {
  const warnings = [];
  if (ordered.includes("cardone") && /opt-?out|unsubscribe|stop contacting|do not call/.test(text)) {
    warnings.push("Persistence stops at a legal opt-out. This framework will not keep contacting someone who asked to stop.");
  }
  if (ordered.includes("belfort")) {
    warnings.push("Straight Line is for true claims and suitable buyers only. Respect a no. See protocol/ETHICS.md rule 4 and skills/belfort/RESEARCH.md#record.");
  }
  if (ordered.includes("garyvee") && ordered.includes("cardone")) {
    warnings.push("Give before you ask. Volume without a native, useful touch is spam and it trains the list to ignore you.");
  }
  return warnings;
}

function byScore(ids, scores, preferred = []) {
  const positions = new Map(preferred.map((id, index) => [id, index]));
  const position = (id) => positions.get(id) ?? preferred.length;
  return [...ids].sort((a, b) => (scores[b] || 0) - (scores[a] || 0)
    || position(a) - position(b) || a.localeCompare(b));
}

function explorationSeat(ranked, picked, parts, learning, intents, text, epsilon) {
  if (!intents.length) return;
  const draw = createHash("sha256").update(text).digest().readUInt32BE() / 2 ** 32;
  const trials = (learning?.outcomes || []).filter((outcome) => {
    const types = outcome.taskTypes || outcome.intents || [];
    return intents.some((type) => types.includes(type));
  }).length;
  return ranked.find((id) => {
    if (picked.has(id) || parts[id].prior < 0.4) return false;
    return draw < epsilon || (parts[id].stats.trials < 3 && (trials === 0 || trials % 4 === 0));
  });
}

function reasonFor(catalog, id, mode, parts, hits, explored, playbook) {
  const skill = catalog.skills.find((item) => item.id === id);
  const part = parts[id] || {};
  const matched = hits[id] || [];
  if (mode === "full-team") return `Full-team pass. ${skill.revenueJob}`;
  if (mode === "diagnose" && matched.length === 0) return `The job is not in a lane yet. Start here: ${skill.revenueJob}`;
  let because = "Pulled in by prior.";
  if (matched.length) because = `Signals: ${matched.join(", ")}.`;
  else if (part.semantic?.score >= 0.23) because = `Semantic match (${part.semantic.score.toFixed(2)}).`;
  else if (playbook && (playbook.members || []).includes(id)) because = `On the ${playbook.id} playbook.`;
  const prior = part.prior ? ` Prior ${part.prior.toFixed(2)} on ${part.taskType}.` : "";
  const explore = explored === id ? " Included to try a member with little record on this task type." : "";
  const rule = part.ruleNotes?.length ? ` Accepted rule applied (${part.rules}).` : "";
  return `${because} ${formatRecord(part.stats)}${prior}${rule} ${skill.revenueJob}${explore}`;
}

function emptyDecision(extra) {
  return {
    ok: false,
    blocked: false,
    error: "Empty task.",
    mode: "empty",
    ordered: [],
    scores: {},
    hits: {},
    intents: [],
    reasons: {},
    why: {},
    warnings: [],
    primary: null,
    playbook: null,
    explored: null,
    records: {},
    parts: {},
    principles: [],
    ...extra,
  };
}

/**
 * Select members by fit and stage coverage. Pipeline order determines
 * the handoff unless the playbook explicitly runs its lead first.
 */
export function routeTask(catalog, task, learning) {
  const text = String(task || "").toLowerCase().trim();
  if (!text) return emptyDecision();
  const blocked = blockedTask(text, catalog);
  if (blocked) {
    return emptyDecision({
      blocked: true,
      blockReason: REFUSAL,
      blockMatch: blocked,
      mode: "blocked",
      error: undefined,
    });
  }

  const full = FULL_TEAM.some((phrase) => text.includes(phrase));
  const rankedBooks = full ? [] : matchPlaybooks(catalog.playbooks || [], text);
  const semantic = semanticMatches(semanticIndex(catalog), text);
  const semanticBooks = [...semantic.playbook.values()].sort((a, b) =>
    b.score - a.score || a.ownerId.localeCompare(b.ownerId));
  const threshold = catalog.routing?.semanticThreshold ?? DEFAULT_ROUTING.semanticThreshold;
  const semanticBook = !full && semanticBooks[0]?.score >= threshold
    ? catalog.playbooks.find((book) => book.id === semanticBooks[0].ownerId) : null;
  const playbook = choosePlaybook(rankedBooks, (book) => {
    const lead = catalog.skills.find((skill) => skill.id === book.lead);
    return lead ? triggerScore(lead, text).score : 0;
  }) || semanticBook;
  const { scores, hits, intents, parts } = scoreSkills(catalog, text, learning, playbook, semantic.member);

  const { minMembers, minScore, scoreRatio, epsilon } = { ...DEFAULT_ROUTING, ...catalog.routing };
  const skills = new Map(catalog.skills.map((skill) => [skill.id, skill]));
  const pipeline = [...skills.keys()].sort((a, b) =>
    skills.get(a).pipelineOrder - skills.get(b).pipelineOrder || a.localeCompare(b));
  if (pipeline.length < 2) return emptyDecision({ error: "A route requires at least two registered members." });

  const ranked = byScore(pipeline, scores, playbook?.members);
  const top = ranked[0];
  const mode = full ? "full-team" : playbook || scores[top] >= minScore ? "targeted" : "diagnose";
  const picked = new Map();
  const pick = (id, reason) => {
    if (!skills.has(id)) return;
    if (!picked.has(id)) picked.set(id, []);
    picked.get(id).push(reason);
  };
  if (full) {
    for (const id of pipeline) pick(id, "full-team");
  } else {
    if (playbook) pick(playbook.lead, "lead");
    if (mode === "diagnose") {
      for (const id of catalog.routing?.diagnoseMembers || []) pick(id, "diagnose");
      if (!picked.size) {
        for (const stage of ["strategy", "offer", "copy"]) {
          pick(pipeline.find((id) => skills.get(id).stage === stage), "diagnose");
        }
      }
    } else {
      if (playbook?.id === "interview") {
        for (const id of guestIds(catalog.skills, text, playbook.lead)) pick(id, "named-guest");
        if (picked.size === 1) pick(playbook.members.find(id => id !== playbook.lead), "listener");
      } else {
        pick(ranked.find((id) => id !== playbook?.lead), "top");
      }
      for (const id of ranked) {
        if (scores[id] >= minScore && scores[id] >= scores[top] * scoreRatio) pick(id, "ratio");
      }
      for (const stage of playbook?.stages || []) {
        if ([...picked.keys()].some((id) => skills.get(id).stage === stage)) continue;
        pick(ranked.find((id) => skills.get(id).stage === stage), "coverage");
      }
    }
    for (const id of ranked) {
      if (picked.size >= Math.max(2, minMembers)) break;
      if (!picked.has(id)) pick(id, "minimum");
    }
  }

  const explored = full ? undefined : explorationSeat(ranked, picked, parts, learning, intents, text, epsilon);
  if (explored) pick(explored, "explorer");
  const ordered = pipeline.filter((id) => picked.has(id));
  if (playbook?.leadFirst && picked.has(playbook.lead)) {
    ordered.splice(ordered.indexOf(playbook.lead), 1);
    ordered.unshift(playbook.lead);
  }
  const reasons = {};
  const records = {};
  const why = {};
  for (const [index, id] of ordered.entries()) {
    const skill = skills.get(id);
    reasons[id] = picked.get(id).includes("named-guest")
      ? "Named interview guest. Keep their evidence separate from the host's questions."
      : reasonFor(catalog, id, mode, parts, hits, explored, playbook);
    records[id] = parts[id]?.stats || emptyStats();
    why[id] = {
      score: scores[id], ...parts[id], keywordHits: hits[id], stage: skill.stage,
      pipelineOrder: skill.pipelineOrder, picked: picked.get(id), explorer: explored === id,
      handoffTo: (skill.handoffTo || []).filter((target) => ordered.indexOf(target) > index),
    };
  }
  const diagnosticLead = mode === "diagnose" && picked.has(catalog.routing?.diagnoseLead)
    ? catalog.routing.diagnoseLead : null;
  const primary = diagnosticLead || ranked.find((id) => picked.has(id));
  const principles = ordered.map((id) => {
    const skill = catalog.skills.find((item) => item.id === id);
    const line = (playbook && skill.principles?.[playbook.id]) || skill.moves?.[0] || skill.revenueJob;
    return { id, name: skill.name, line };
  });
  return {
    ok: true,
    blocked: false,
    mode,
    primary,
    ordered,
    scores,
    hits,
    intents,
    reasons,
    why,
    warnings: warningsFor(text, ordered),
    playbook: playbook
      ? {
          id: playbook.id,
          title: playbook.title,
          label: playbook.label || playbook.title,
          taskTypes: playbook.taskTypes || [playbook.id],
          lead: playbook.lead,
          steps: playbook.steps || [],
          produces: playbook.produces || [],
        }
      : null,
    explored: explored ?? null,
    records,
    parts,
    principles,
  };
}
