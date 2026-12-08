// @ts-nocheck
import { randomUUID } from "node:crypto";
import { routeTask } from "./router.mjs";
import { taskTerms } from "./match.mjs";

export function emptyOverlay() {
  return {
    version: 2,
    intentBias: {},
    pairStats: {},
    lessons: [],
    outcomes: [],
    pendingRules: [],
    insights: [],
  };
}

/** Doctrine lives in the catalog. Overlay is the only thing we persist. */
export function hydrate(catalog, overlay) {
  const extra = overlay || emptyOverlay();
  return {
    version: 2,
    intentBias: { ...(extra.intentBias || {}) },
    pairStats: { ...(extra.pairStats || {}) },
    lessons: [...(catalog.doctrine || []), ...(extra.lessons || [])],
    outcomes: [...(extra.outcomes || [])],
    pendingRules: [...(extra.pendingRules || [])],
    insights: [...(extra.insights || [])],
    acceptedRules: [...(extra.acceptedRules || [])],
  };
}

export function toOverlay(state) {
  return {
    version: 2,
    intentBias: state.intentBias || {},
    pairStats: state.pairStats || {},
    lessons: (state.lessons || []).filter((lesson) => lesson.kind !== "doctrine" || lesson.learned),
    outcomes: state.outcomes || [],
    pendingRules: state.pendingRules || [],
    insights: state.insights || [],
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
    [/follow|dial|speed|activity|no one called|nobody replied|no replies/, "cardone"],
    [/objection|call|think|close|tone/, "belfort"],
    [/letter|headline|subject|deadline|direct|mail|email/, "kennedy"],
    [/content|tiktok|reel|short|post|attention|organic/, "garyvee"],
    [/brand|audience|remarkable|position|generic/, "godin"],
    [/stuck|fear|didn't do|did not do|procrastinat|state/, "robbins"],
  ];
  for (const [re, id] of rules) {
    if (re.test(text) && catalog.skills.some((skill) => skill.id === id)) return id;
  }
  return skills[0] || catalog.skills[0]?.id || null;
}

function nameOf(catalog, id) {
  return catalog.skills.find((skill) => skill.id === id)?.name || id;
}

function labelList(catalog, ids) {
  if (!ids.length) return "the desk";
  return ids.map((id) => nameOf(catalog, id)).join(", ");
}

/**
 * The suggested rule names someone who was actually on the job.
 * An explicit lead is kept. The route's lead is kept only when they
 * were among the attributed members. Otherwise the first attributed member owns it.
 */
function chooseLead(outcome, skills, priorPrimary) {
  if (outcome.explicitLead && outcome.lead) return outcome.lead;
  if (outcome.lead && skills.includes(outcome.lead)) return outcome.lead;
  if (priorPrimary && skills.includes(priorPrimary)) return priorPrimary;
  return skills[0] || null;
}

function suggestRule(catalog, { id, at, taskType, member, teacher, note, actual }) {
  const memberName = nameOf(catalog, member);
  const teacherName = nameOf(catalog, teacher);
  const problem = note || actual || "the last attempt missed.";
  return {
    id: `rule-${id}`,
    status: "pending",
    taskType,
    member,
    teacher,
    delta: -0.8,
    at,
    text: `On ${taskType}, do not lead with ${memberName} while this stays true: ${problem} Let ${teacherName} correct the promise or the proof before ${memberName} runs the same play.`,
  };
}

/**
 * One outcome updates every member who was on the job.
 * A loss lowers their weight on that task type, logs the miss,
 * and files one suggested rule for the lead.
 */
export function applyFeedback(catalog, state, outcome) {
  const next = {
    intentBias: { ...(state.intentBias || {}) },
    pairStats: { ...(state.pairStats || {}) },
    lessons: [...(state.lessons || [])],
    outcomes: [...(state.outcomes || [])],
    pendingRules: [...(state.pendingRules || [])],
    insights: [...(state.insights || [])],
    acceptedRules: [...(state.acceptedRules || [])],
  };
  const prior = outcome.replaying && outcome.taskTypes?.length && outcome.members?.length && outcome.lead
    ? { ordered: outcome.members, intents: outcome.taskTypes, primary: outcome.lead }
    : routeTask(catalog, outcome.task, state);
  const skills = (outcome.skills?.length ? outcome.skills : outcome.members?.length ? outcome.members : prior.ordered).filter(Boolean);
  const intents = outcome.taskTypes?.length ? outcome.taskTypes : prior.intents?.length ? prior.intents : ["general"];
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

  const teacher = outcome.teacher && catalog.skills.some((skill) => skill.id === outcome.teacher)
    ? outcome.teacher
    : teacherFor(catalog, outcome.note, skills);
  const pupils = skills.filter((id) => id !== teacher);
  const whenTerms = taskTerms(outcome.task);
  const revenue = Number(outcome.revenue) || 0;
  const note = String(outcome.note || "").trim();
  const at = outcome.at || new Date().toISOString();
  const id = outcome.id || `out-${randomUUID()}`;
  const expected = String(outcome.expected || "").trim() || "A result you could collect on from the members who ran this.";
  const actual = String(outcome.actual || "").trim() || note || "It underperformed.";
  const lead = chooseLead(outcome, skills, prior.primary) || teacher;
  const lesson = {
    id,
    kind: "outcome",
    learned: true,
    win,
    from: teacher,
    teaches: pupils.length ? pupils : skills,
    whenTerms,
    delta: win ? 0.45 : -0.55,
    revenue,
    task: outcome.task,
    at,
    text: win
      ? `${nameOf(catalog, teacher)} to ${labelList(catalog, pupils.length ? pupils : skills)}: this shape won${revenue ? ` ($${revenue})` : ""}. ${note || "Keep the same mix when the job looks like this."}`
      : `${nameOf(catalog, teacher)} to ${labelList(catalog, pupils.length ? pupils : skills)}: this shape lost. ${note || "Change the promise, the proof, or the audience before running it again."}`,
  };
  next.lessons.push(lesson);

  let suggestion = null;
  if (!win && lead) {
    const taskType = intents.find((intent) => intent !== "general") || intents[0] || "general";
    suggestion = suggestRule(catalog, { id, at, taskType, member: lead, teacher, note, actual });
    const index = next.pendingRules.findIndex((rule) => rule.member === suggestion.member && rule.taskType === suggestion.taskType);
    if (index >= 0) {
      suggestion.id = next.pendingRules[index].id;
      next.pendingRules[index] = suggestion;
    } else {
      next.pendingRules.push(suggestion);
    }
  }

  const record = {
    id,
    at,
    task: outcome.task,
    win,
    revenue,
    skills,
    members: skills,
    teacher,
    note,
    intents,
    taskTypes: intents,
    lead,
  };
  if (!win) {
    record.expected = expected;
    record.actual = actual;
  }
  next.outcomes.push(record);

  const event = {
    kind: win ? "outcome" : "miss",
    ...record,
  };
  if (suggestion) event.suggestion = suggestion;

  return { state: next, lesson, decision: prior, suggestion, event };
}

export function addInsight(state, insight) {
  const next = {
    ...state,
    intentBias: { ...(state.intentBias || {}) },
    pairStats: { ...(state.pairStats || {}) },
    lessons: [...(state.lessons || [])],
    outcomes: [...(state.outcomes || [])],
    pendingRules: [...(state.pendingRules || [])],
    insights: [...(state.insights || [])],
    acceptedRules: [...(state.acceptedRules || [])],
  };
  const row = {
    id: insight.id || `insight-${randomUUID()}`,
    member: insight.member,
    taskType: insight.taskType || null,
    text: String(insight.text || "").trim(),
    at: insight.at || new Date().toISOString(),
  };
  next.insights = [...next.insights, row].slice(-200);
  return { state: next, insight: row, event: { kind: "insight", ...row } };
}
