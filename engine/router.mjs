// @ts-nocheck
import { hasTerm } from "./match.mjs";

export const PIPELINE = [
  "godin",
  "hormozi",
  "kennedy",
  "brunson",
  "garyvee",
  "belfort",
  "cardone",
  "robbins",
];

const BLOCKERS = [
  { re: /\bscam\b/i, why: "scam" },
  { re: /\bfraud\b/i, why: "fraud" },
  { re: /\bfake reviews?\b/i, why: "fake reviews" },
  { re: /\bfake testimonials?\b/i, why: "fake testimonials" },
  { re: /\bfake scarcity\b/i, why: "fake scarcity" },
  { re: /\bignore (their |the )?(unsubscribe|opt-?out)\b/i, why: "ignore opt-out" },
  { re: /\blie about\b/i, why: "lie" },
  { re: /\bguaranteed (investment )?returns\b/i, why: "guaranteed returns" },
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
];

export function detectIntents(catalog, text) {
  const found = [];
  for (const intent of catalog.intents) {
    if (intent.terms.some((term) => hasTerm(text, term))) found.push(intent.id);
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

export function scoreSkills(catalog, text, learning) {
  const state = learning || { intentBias: {}, lessons: [] };
  const intents = detectIntents(catalog, text);
  const scores = {};
  const hits = {};
  for (const skill of catalog.skills) {
    let score = 0;
    const matched = [];
    for (const trig of skill.triggers) {
      if (hasTerm(text, trig.term)) {
        score += trig.w;
        matched.push(trig.term);
      }
    }
    for (const trig of skill.negative || []) {
      if (hasTerm(text, trig.term)) score -= trig.w;
    }
    for (const intent of intents) {
      score += state.intentBias?.[`${intent}:${skill.id}`] || 0;
    }
    for (const lesson of state.lessons || []) {
      score += lessonDelta(lesson, skill.id, text);
    }
    scores[skill.id] = Math.round(score * 100) / 100;
    hits[skill.id] = matched;
  }
  return { scores, hits, intents };
}

function warningsFor(text, ordered) {
  const warnings = [];
  if (
    ordered.includes("cardone") &&
    /opt-?out|unsubscribe|stop contacting|do not call/.test(text)
  ) {
    warnings.push(
      "Persistence stops at a legal opt-out. This framework will not keep contacting someone who asked to stop.",
    );
  }
  if (ordered.includes("belfort")) {
    warnings.push(
      "Straight Line is for true claims only. Belfort's securities-fraud conviction is a constraint, not a playbook.",
    );
  }
  if (ordered.includes("garyvee") && ordered.includes("cardone")) {
    warnings.push(
      "Give before you ask. Volume without a native, useful touch is spam and it trains the list to ignore you.",
    );
  }
  return warnings;
}

/**
 * Pick 1–3 skills, or all 8 on an explicit full-team ask.
 * Order is always the revenue pipeline, not raw score.
 */
export function routeTask(catalog, task, learning) {
  const text = String(task || "").toLowerCase().trim();
  if (!text) {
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
    };
  }
  const blocked = BLOCKERS.find((item) => item.re.test(text));
  if (blocked) {
    return {
      ok: false,
      blocked: true,
      blockReason:
        "Refused. The goal is revenue from promises you can keep. No fake proof, fake scarcity, ignored opt-outs, or fraud.",
      blockMatch: blocked.why,
      mode: "blocked",
      ordered: [],
      scores: {},
      hits: {},
      intents: [],
      reasons: {},
      warnings: [],
      primary: null,
    };
  }

  const { scores, hits, intents } = scoreSkills(catalog, text, learning);
  const full = FULL_TEAM.some((phrase) => text.includes(phrase));
  let chosen;
  let mode;
  if (full) {
    chosen = [...PIPELINE];
    mode = "full-team";
  } else {
    const ranked = [...catalog.skills].sort((a, b) => scores[b.id] - scores[a.id]);
    const top = scores[ranked[0].id];
    if (top < 3) {
      chosen = ["godin", "hormozi", "kennedy"];
      mode = "diagnose";
    } else {
      chosen = [ranked[0].id];
      mode = "targeted";
      for (const skill of ranked.slice(1)) {
        if (chosen.length >= 3) break;
        if (scores[skill.id] >= 3 && scores[skill.id] >= top * 0.45) chosen.push(skill.id);
      }
    }
  }

  const ordered = PIPELINE.filter((id) => chosen.includes(id));
  const reasons = {};
  for (const id of ordered) {
    const skill = catalog.skills.find((item) => item.id === id);
    const matched = hits[id] || [];
    if (mode === "full-team") {
      reasons[id] = `Full-team pass. ${skill.revenueJob}`;
    } else if (mode === "diagnose" && matched.length === 0) {
      reasons[id] = `The job is not in a lane yet. Start here: ${skill.revenueJob}`;
    } else {
      const because = matched.length ? `Signals: ${matched.join(", ")}.` : "Pulled in by learned bias.";
      reasons[id] = `${because} ${skill.revenueJob}`;
    }
  }
  const primary = [...ordered].sort((a, b) => (scores[b] || 0) - (scores[a] || 0))[0] || null;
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
  };
}
