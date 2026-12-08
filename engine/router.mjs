// @ts-nocheck
import { hasTerm } from "./match.mjs";
import { blendScore, emptyStats, formatRecord, LEAD_BONUS, MIN_PRIOR, PRIOR_SCALE, statsFor } from "./stats.mjs";
import { choosePlaybook, matchPlaybooks } from "./playbooks.mjs";

const BLOCKERS = [
  { re: /\bscam\b/i, why: "scam" },
  { re: /\bfraud\b/i, why: "fraud" },
  { re: /\bfake reviews?\b/i, why: "fake reviews" },
  { re: /\bfake testimonials?\b/i, why: "fake testimonials" },
  { re: /\bfake proof\b/i, why: "fake proof" },
  { re: /\binvent(ed)? (a )?testimonials?\b/i, why: "invented testimonial" },
  { re: /\bfake scarcity\b/i, why: "fake scarcity" },
  { re: /\bignore (their |the )?(unsubscribe|opt-?out)\b/i, why: "ignore opt-out" },
  { re: /\blie about\b/i, why: "lie" },
  { re: /\bguaranteed (investment )?returns\b/i, why: "guaranteed returns" },
  { re: /\bguarantee[d]? (an? )?income\b/i, why: "guaranteed income" },
  { re: /\bpump and dump\b/i, why: "pump and dump" },
  { re: /\bmisrepresent\b/i, why: "misrepresent" },
];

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

const MAX_MEMBERS = 3;
const MIN_SCORE = 3;
const SCORE_RATIO = 0.45;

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
export function scoreSkills(catalog, text, learning, playbook) {
  const state = learning || { intentBias: {}, lessons: [], outcomes: [], acceptedRules: [] };
  const intents = detectIntents(catalog, text);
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
    const score = round(blended + bias + lessons + rules.delta);
    scores[skill.id] = score;
    hits[skill.id] = trig.matched;
    parts[skill.id] = {
      trigger: round(trig.score),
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
    warnings.push("Straight Line is for true claims only. Belfort's securities-fraud conviction is a constraint, not a playbook.");
  }
  if (ordered.includes("garyvee") && ordered.includes("cardone")) {
    warnings.push("Give before you ask. Volume without a native, useful touch is spam and it trains the list to ignore you.");
  }
  return warnings;
}

function diagnoseTeam(catalog) {
  const preferred = ["godin", "hormozi", "kennedy"].filter((id) => (catalog.pipeline || []).includes(id));
  if (preferred.length) return preferred;
  return (catalog.pipeline || []).slice(0, MAX_MEMBERS);
}

function byScore(ids, scores) {
  return [...ids].sort((a, b) => (scores[b] || 0) - (scores[a] || 0) || String(a).localeCompare(String(b)));
}

function takeTop(ranked, scores) {
  const chosen = [];
  const top = scores[ranked[0]] ?? 0;
  for (const id of ranked) {
    if (chosen.length >= MAX_MEMBERS) break;
    if (scores[id] >= MIN_SCORE && (chosen.length === 0 || scores[id] >= top * SCORE_RATIO)) chosen.push(id);
  }
  return chosen;
}

/**
 * Every fourth recorded outcome on a lane, offer one seat to a declared
 * specialist who has almost no record there. Never replaces the lead.
 */
function maybeExplore(chosen, ranked, scores, parts, learning, intents) {
  const outcomes = learning?.outcomes || [];
  const trials = outcomes.filter((outcome) => {
    const types = outcome.taskTypes || outcome.intents || [];
    return intents.some((type) => types.includes(type));
  }).length;
  if (trials < 4 || trials % 4 !== 0) return { chosen, explored: null };
  let explorer = null;
  for (const id of ranked) {
    if (chosen.includes(id)) continue;
    const part = parts[id];
    if (!part || part.prior < 0.4) continue;
    if ((part.stats?.trials || 0) >= 2) continue;
    if ((scores[id] || 0) < 2) continue;
    explorer = id;
    break;
  }
  if (!explorer) return { chosen, explored: null };
  const next = [...chosen];
  if (next.length < MAX_MEMBERS) next.push(explorer);
  else next[next.length - 1] = explorer;
  return { chosen: next, explored: explorer };
}

function reasonFor(catalog, id, mode, parts, hits, explored, playbook) {
  const skill = catalog.skills.find((item) => item.id === id);
  const part = parts[id] || {};
  const matched = hits[id] || [];
  if (mode === "full-team") return `Full-team pass. ${skill.revenueJob}`;
  if (mode === "diagnose" && matched.length === 0) return `The job is not in a lane yet. Start here: ${skill.revenueJob}`;
  let because = "Pulled in by prior.";
  if (matched.length) because = `Signals: ${matched.join(", ")}.`;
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
 * Pick 1–3 members, or the whole pipeline on an explicit full-team ask.
 * Work order is pipeline order. The lead is whoever scored highest.
 */
export function routeTask(catalog, task, learning) {
  const text = String(task || "").toLowerCase().trim();
  if (!text) return emptyDecision();
  const blocked = BLOCKERS.find((item) => item.re.test(text));
  if (blocked) {
    return emptyDecision({
      blocked: true,
      blockReason: "Refused. The goal is revenue from promises you can keep. No fake proof, fake scarcity, ignored opt-outs, or fraud.",
      blockMatch: blocked.why,
      mode: "blocked",
      error: undefined,
    });
  }

  const full = FULL_TEAM.some((phrase) => text.includes(phrase));
  const rankedBooks = full ? [] : matchPlaybooks(catalog.playbooks || [], text);
  const playbook = choosePlaybook(rankedBooks, (book) => {
    const lead = catalog.skills.find((skill) => skill.id === book.lead);
    return lead ? triggerScore(lead, text).score : 0;
  });
  const { scores, hits, intents, parts } = scoreSkills(catalog, text, learning, playbook);

  let chosen;
  let mode;
  let explored = null;
  if (full) {
    chosen = [...(catalog.pipeline || [])];
    mode = "full-team";
  } else if (playbook) {
    const candidateIds = new Set(playbook.members || []);
    for (const skill of catalog.skills) {
      if ((parts[skill.id]?.trigger || 0) >= MIN_SCORE) candidateIds.add(skill.id);
    }
    const ranked = byScore([...candidateIds], scores);
    chosen = ranked.length ? takeTop(ranked, scores) : [];
    if (!chosen.length && ranked[0]) chosen = [ranked[0]];
    const seat = maybeExplore(chosen, ranked, scores, parts, learning, intents);
    chosen = seat.chosen;
    explored = seat.explored;
    mode = "targeted";
  } else {
    const ranked = byScore(catalog.skills.map((skill) => skill.id), scores);
    const top = scores[ranked[0]] ?? 0;
    if (top < MIN_SCORE) {
      chosen = diagnoseTeam(catalog);
      mode = "diagnose";
    } else {
      chosen = takeTop(ranked, scores);
      mode = "targeted";
      const seat = maybeExplore(chosen, ranked, scores, parts, learning, intents);
      chosen = seat.chosen;
      explored = seat.explored;
    }
  }

  const pipeline = catalog.pipeline || [];
  const ordered = pipeline.filter((id) => chosen.includes(id));
  for (const id of chosen) {
    if (!ordered.includes(id)) ordered.push(id);
  }
  const reasons = {};
  const records = {};
  for (const id of ordered) {
    reasons[id] = reasonFor(catalog, id, mode, parts, hits, explored, playbook);
    records[id] = parts[id]?.stats || emptyStats();
  }
  const primary = byScore(ordered, scores)[0] || null;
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
    explored,
    records,
    parts,
    principles,
  };
}
