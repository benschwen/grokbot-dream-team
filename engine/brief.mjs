// @ts-nocheck

const ARTIFACTS = {
  godin(task) {
    return [
      "SMALLEST VIABLE AUDIENCE",
      `Who already says "people like us do this" about: ${task}`,
      "Write one sentence they would repeat to a peer. If a stranger would not remark on it, it is not ready.",
      "Status, affiliation, or utility — pick the one reason they tell someone else.",
      "Permission test: would they be glad this showed up, or would they feel interrupted?",
      "Promise you will keep when it is inconvenient. That promise is the brand. A logo is not.",
    ];
  },
  hormozi(task) {
    return [
      "VALUE EQUATION — score 1 to 10, then attack the worst number",
      "Dream outcome (their words, not yours):",
      "Perceived likelihood you can prove without inventing a result:",
      "Time delay to the first win:",
      "Effort and sacrifice they still have to make:",
      `GRAND SLAM for: ${task}`,
      "List every problem between yes and the outcome. Attach a vehicle that solves each one.",
      "Stack: core + bonuses that remove a specific fear. Name the offer for the result, not the mechanism.",
      "Guarantee you can honor. Scarcity only if the cap is real.",
      "MONEY MODEL — one next yes, not a menu",
      "Attraction (gets the first yes) → upsell (the obvious next problem) → downsell (smaller scope, same honesty) → continuity (a problem that repeats).",
    ];
  },
  kennedy(task) {
    return [
      "CONTROL — one market, one message, one action, one number",
      `Job: ${task}`,
      "Avatar: one person, the conversation already in their head, the phrase they use.",
      "Headline: specific result + time + the fear you remove.",
      "Proof you actually have. If you do not have it, collect it. Do not borrow it.",
      "Offer + reason-why + a deadline that is true + one response device.",
      "Math before spend: gross profit per customer, allowable cost to acquire, cost per response, cost per sale.",
      "Ship one control. Change one variable. Keep the winner. Kill what does not pay.",
    ];
  },
  brunson(task) {
    return [
      "VALUE LADDER",
      `Dream customer for: ${task}`,
      "Bait (free, solves one narrow problem completely) → frontend → core → premium → continuity.",
      "New opportunity or an '-er' improvement? Improvements lose. Name the vehicle.",
      "Big domino: the one belief that makes the other objections irrelevant. It must be true.",
      "Hook stops them. Story is the epiphany, not a résumé. Offer is the stack, revealed piece by piece, value totaled before price.",
      "One funnel, one next yes. Dream 100: earn the relationship before you buy the audience.",
    ];
  },
  garyvee(task) {
    return [
      "UNDERPRICED ATTENTION",
      `Where does the buyer of this already spend time: ${task}`,
      "Cohorts with teeth. One bland ad for everyone is boardroom-centric.",
      "Native to the platform. First three seconds earn the rest. Document a real moment; do not wait for a commercial.",
      "Pillar recording → cut the working hooks into short native pieces.",
      "Jab, jab, jab, then ask. Give value. If they do not take the ask, give again. Do not punish the no.",
      "Amplify only winners. Organic is the test. Paid is the volume knob on something that already holds attention.",
    ];
  },
  belfort(task) {
    return [
      "STRAIGHT LINE — truthful certainty only",
      `Conversation: ${task}`,
      "Open in control and gather facts: pain, how long, what they already tried, who decides, what done looks like.",
      "Three tens. Sell the lowest one: the product will work for them, they trust you, they trust the company behind it.",
      "Loop, do not argue. 'Does the idea make sense?' If yes, the stall is certainty or logistics. Rebuild the weak ten with real proof and ask again.",
      "Tonality: certainty, then sincerity, then a reasonable person. Scarcity only if the limit is real.",
      "Future cost of staying the same versus the real cost of changing. No invented track record. No fake tonight-only.",
    ];
  },
  cardone(task) {
    return [
      "ACTIVITY MATH",
      `Target: ${task}`,
      "10X is a number of conversations, not a mood. Write the target, the close rate you have evidence for, and the conversations required this week.",
      "Find the leak: lead → first contact → conversation → offer → follow-up → collected cash.",
      "Speed to lead is part of the offer. Same day is the standard.",
      "Cadence that adds something each time: day 0, 1, 2, 4, 7, 14, 30, then monthly. Call, text, email.",
      "Stop on opt-out, stop, or 'do not contact.' That is the law and the brand.",
      "Scoreboard the team on collected revenue and attempts. The person closest to the buyer owns the next step.",
    ];
  },
  robbins(task) {
    return [
      "STATE, THEN STORY, THEN THE PLAN YOU ALREADY HAVE",
      `Standard for: ${task}`,
      "Two minutes before the work: breath, posture, one line said out loud about who you are on this job.",
      "RPM — Result (a number and a date), Purpose (the reason it matters this week), Massive action (three moves that happen today).",
      "Which of the six needs is the buyer missing: certainty, variety, significance, connection, growth, contribution? Sell to that, honestly.",
      "Which need is the operator using as an excuse? Name it. Do the first physical action in the next 15 minutes.",
    ];
  },
};

export function composeBrief(catalog, decision, task) {
  if (!decision.ok) {
    return {
      blocked: Boolean(decision.blocked),
      headline: decision.blocked ? "Stopped" : "Nothing to run",
      summary: decision.blockReason || decision.error || "No brief.",
      sections: [],
      today: [],
      lessons: [],
      prompt: "",
    };
  }
  const byId = Object.fromEntries(catalog.skills.map((skill) => [skill.id, skill]));
  const relevantLessons = (decision && catalog && []) || [];
  const lessons = pickLessons(catalog, decision, task);
  const sections = decision.ordered.map((id) => {
    const skill = byId[id];
    const render = ARTIFACTS[id];
    return {
      id,
      name: skill.name,
      role: skill.role,
      primary: id === decision.primary,
      why: decision.reasons[id],
      moves: skill.moves,
      artifact: render ? render(task.trim()) : [],
      handoff: skill.handoff,
    };
  });
  const today = sections.map((section) => ({
    id: section.id,
    name: section.name,
    action: section.moves[0],
  }));
  const summary =
    decision.mode === "diagnose"
      ? "No lane was obvious, so the desk starts at who it is for, what they buy, and a message you can measure."
      : decision.mode === "full-team"
        ? "Full desk. Each skill does its job in pipeline order. Do not let the loudest one skip the offer."
        : `${byId[decision.primary].name} leads. ${sections.length === 1 ? "One skill is enough." : "Support stays in its lane."}`;
  return {
    blocked: false,
    headline: byId[decision.primary].role,
    summary,
    mode: decision.mode,
    primary: decision.primary,
    warnings: decision.warnings,
    sections,
    today,
    lessons,
    prompt: buildPrompt(catalog, decision, task, sections, lessons),
  };
}

function pickLessons(catalog, decision, task) {
  const stateLessons = [];
  // Lessons are passed via decision only if the caller stuffed them.
  // composeBrief reads catalog.doctrine plus an optional decision.lessonBank.
  const bank = decision.lessonBank || catalog.doctrine || [];
  for (const lesson of bank) {
    const teachesChosen = (lesson.teaches || []).some((id) => decision.ordered.includes(id));
    if (!teachesChosen && !decision.ordered.includes(lesson.from)) continue;
    const terms = lesson.whenTerms || [];
    if (terms.length && !terms.some((term) => task.toLowerCase().includes(term))) continue;
    stateLessons.push(lesson);
  }
  return stateLessons.slice(-6);
}

export function buildPrompt(catalog, decision, task, sections, lessons) {
  const lines = [];
  lines.push("You are the Dream Team desk. One operator. Eight skills. The only score that matters is revenue you can collect without lying.");
  lines.push(`Task: ${task.trim()}`);
  lines.push(`Mode: ${decision.mode}. Lead skill: ${decision.primary}. Order: ${decision.ordered.join(" → ")}.`);
  lines.push("Rules:");
  lines.push("- Do not invent proof, testimonials, scarcity, or income claims.");
  lines.push("- Honor opt-outs. No pressure that misstates the offer.");
  lines.push("- If a skill conflicts, earlier pipeline steps win on the promise; later steps only execute it.");
  lines.push("- End with the single next action that can happen today and the number you will watch.");
  if (decision.warnings?.length) {
    lines.push("Warnings:");
    for (const warning of decision.warnings) lines.push(`- ${warning}`);
  }
  for (const section of sections) {
    lines.push("");
    lines.push(`## ${section.name} — ${section.role}`);
    lines.push(section.why);
    lines.push("Do:");
    for (const move of section.moves) lines.push(`- ${move}`);
    lines.push("Produce:");
    for (const line of section.artifact) lines.push(`- ${line}`);
    lines.push(`Then hand to: ${section.handoff}`);
  }
  if (lessons.length) {
    lines.push("");
    lines.push("## What the team has already learned");
    for (const lesson of lessons) lines.push(`- ${lesson.text}`);
  }
  lines.push("");
  lines.push("Write the assets now. Label anything still unknown as UNKNOWN. Do not fill unknowns with fiction.");
  return lines.join("\n");
}

export function attachLessons(decision, learning) {
  return { ...decision, lessonBank: learning?.lessons || [] };
}
