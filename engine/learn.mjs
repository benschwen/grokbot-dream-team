// @ts-nocheck
import { routeTask } from "./router.mjs";
import { taskTerms } from "./match.mjs";

export function emptyOverlay() {
  return { intentBias: {}, pairStats: {}, lessons: [], outcomes: [] };
}

/** Doctrine lives in the catalog. Overlay is the only thing we persist. */
export function hydrate(catalog, overlay) {
  const extra = overlay || emptyOverlay();
  return {
    version: 1,
    intentBias: { ...(extra.intentBias || {}) },
    pairStats: { ...(extra.pairStats || {}) },
    lessons: [...(catalog.doctrine || []), ...(extra.lessons || [])],
    outcomes: [...(extra.outcomes || [])],
  };
}

export function toOverlay(state) {
  return {
    intentBias: state.intentBias || {},
    pairStats: state.pairStats || {},
    lessons: (state.lessons || []).filter((lesson) => lesson.kind !== "doctrine" || lesson.learned),
    outcomes: state.outcomes || [],
  };
}

function clamp(n) {
  return Math.round(Math.max(-2.5, Math.min(3, n)) * 100) / 100;
}

function teacherFor(catalog, note, skills) {
  const text = String(note || "").toLowerCase();
  const rules = [
    [/offer|price|guarantee|bonus|value/, "hormozi"],
    [/funnel|webinar|ladder|hook/, "brunson"],
    [/follow|dial|speed|activity|no one called/, "cardone"],
    [/objection|call|think|close|tone/, "belfort"],
    [/letter|headline|deadline|direct|mail/, "kennedy"],
    [/content|tiktok|reel|post|attention|organic/, "garyvee"],
    [/brand|audience|remarkable|position|generic/, "godin"],
    [/stuck|fear|didn't do|did not do|procrastinat|state/, "robbins"],
  ];
  for (const [re, id] of rules) {
    if (re.test(text)) return id;
  }
  return skills[0] || catalog.skills[0].id;
}

/**
 * One outcome updates every skill that touched the job.
 * The lesson is written in the teacher's voice and filed on the others,
 * so the next route literally changes.
 */
export function applyFeedback(catalog, state, outcome) {
  const next = {
    intentBias: { ...(state.intentBias || {}) },
    pairStats: { ...(state.pairStats || {}) },
    lessons: [...(state.lessons || [])],
    outcomes: [...(state.outcomes || [])],
  };
  const prior = routeTask(catalog, outcome.task, state);
  const skills = (outcome.skills?.length ? outcome.skills : prior.ordered).filter(Boolean);
  const intents = prior.intents?.length ? prior.intents : ["general"];
  const win = Boolean(outcome.win);
  const step = win ? 0.35 : -0.25;
  for (const intent of intents) {
    for (const skill of skills) {
      const key = `${intent}:${skill}`;
      next.intentBias[key] = clamp((next.intentBias[key] || 0) + step);
    }
  }

  if (skills.length >= 2) {
    const pair = [...skills].sort().join("+");
    const stat = { ...(next.pairStats[pair] || { wins: 0, losses: 0 }) };
    if (win) stat.wins += 1;
    else stat.losses += 1;
    next.pairStats[pair] = stat;
  }

  const teacher = teacherFor(catalog, outcome.note, skills);
  const pupils = skills.filter((id) => id !== teacher);
  const whenTerms = taskTerms(outcome.task);
  const revenue = Number(outcome.revenue) || 0;
  const note = String(outcome.note || "").trim();
  const lesson = {
    id: `out-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    kind: "outcome",
    learned: true,
    win,
    from: teacher,
    teaches: pupils.length ? pupils : skills,
    whenTerms,
    delta: win ? 0.45 : -0.55,
    revenue,
    task: outcome.task,
    at: new Date().toISOString(),
    text: win
      ? `${nameOf(catalog, teacher)} to ${labelList(catalog, pupils.length ? pupils : skills)}: this shape won${revenue ? ` ($${revenue})` : ""}. ${note || "Keep the same mix when the job looks like this."}`
      : `${nameOf(catalog, teacher)} to ${labelList(catalog, pupils.length ? pupils : skills)}: this shape lost. ${note || "Change the promise, the proof, or the audience before running it again."}`,
  };
  next.lessons.push(lesson);
  next.outcomes.push({
    at: lesson.at,
    task: outcome.task,
    win,
    revenue,
    skills,
    teacher,
    note,
    intents,
  });
  return { state: next, lesson, decision: prior };
}

function nameOf(catalog, id) {
  return catalog.skills.find((skill) => skill.id === id)?.name || id;
}

function labelList(catalog, ids) {
  if (!ids.length) return "the desk";
  return ids.map((id) => nameOf(catalog, id)).join(", ");
}
