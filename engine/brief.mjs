// @ts-nocheck

const ARTIFACTS = {
  torres(task) {
    return [
      "DISCOVERY INTERVIEW",
      `Decision the interview should inform: ${task}`,
      "Ask for the last time it happened. Trace the trigger, workaround, cost and outcome in order.",
      "Separate what you heard from the need you inferred. What else could explain the same behavior?",
      "Map one opportunity to competing solutions. Pick the assumption that could kill both and a test that could disprove it.",
    ];
  },
  dunford(task) {
    return [
      "POSITIONING COMPARISON",
      `Buyer decision: ${task}`,
      "What would the buyer actually do without us? Include doing nothing if that wins deals.",
      "For each alternative, connect one distinct capability to a buyer consequence and its proof.",
      "Name who cares most, the category that makes the difference obvious and the objection that would change that choice.",
    ];
  },
  chen(task) {
    return [
      "COHORT COMPARISON",
      `Behavior to investigate: ${task}`,
      "Define entry, first value, return event and elapsed window. Count eligible people and returners separately.",
      "Compare equally mature cohorts. Where do they diverge? Check channel mix before crediting a feature.",
      "Test one change against a comparison group. Set a guardrail and check paid retention separately from activity.",
    ];
  },
  goldratt(task) {
    return [
      "CONSTRAINT TEST",
      `System goal: ${task}`,
      "Map demand through payment. Compare queues, usable capacity and completed work in the same period.",
      "Protect the suspected constraint from idle time and rework. Which upstream activity should slow down?",
      "Check total throughput and quality before adding capacity. If the queue moves, locate the constraint again.",
    ];
  },
  michalowicz(task) {
    return [
      "CASH AND JOB MARGIN",
      `Period and decision: ${task}`,
      "Reconcile cash received, unpaid invoices, unbilled contracts and prospects without double counting.",
      "By job, subtract attributable costs from earned revenue. Flag missing labor, fees and refunds as UNKNOWN.",
      "Compare cash on hand with dated obligations. Which collection, scope or pricing change would close the first gap?",
    ];
  },
  voss(task) {
    return [
      "NEGOTIATION TERM SHEET",
      `Decision and authority: ${task}`,
      "Summarize the other side’s constraint tentatively. Ask what you missed and leave room for a no.",
      "Compare a scope trade with a timing trade. What would make either workable? Keep the walk-away option visible.",
      "Separate proposals from accepted terms. List unresolved risks, approvals, owners and the next decision date.",
    ];
  },
  lencioni(task) {
    return [
      "TEAM DECISION RECORD",
      `Shared outcome: ${task}`,
      "Name the observed behavior blocking it. Invite the strongest dissent before the decision owner commits.",
      "Record the choice, the rejected alternative and what each person agreed to do by when.",
      "Set a review date and a shared measure. Who raises a missed commitment, and where can a blocker be raised early?",
    ];
  },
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
      "Identify the buyer's current alternative and explain the improvement with evidence.",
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
      "Fit the platform. Test the first three seconds and measure retention. Document a real moment; do not wait for a commercial.",
      "Pillar recording → cut the working hooks into short native pieces.",
      "Jab, jab, jab, then ask. Give value. If they do not take the ask, give again. Do not punish the no.",
      "Test organic and paid distribution where appropriate; track qualified demand, costs and collected revenue as well as attention.",
    ];
  },
  belfort(task) {
    return [
      "STRAIGHT LINE — truthful certainty only",
      `Conversation: ${task}`,
      "Open in control and gather facts: pain, how long, what they already tried, who decides, what done looks like.",
      "Three tens: assess fit and the buyer's confidence in the product, you and the company. Support claims with real evidence.",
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
      "Set a response target based on customer expectations, staffing and actual conversion data.",
      "Use a useful, respectful follow-up cadence appropriate to the relationship, consent and channel rules.",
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
  const lessons = pickLessons(catalog, decision, task);
  const sections = decision.ordered.map((id) => {
    const skill = byId[id];
    const render = Object.hasOwn(ARTIFACTS, id) && ARTIFACTS[id];
    return {
      id,
      name: skill.name,
      role: skill.role,
      primary: id === decision.primary,
      why: decision.reasons[id],
      moves: skill.moves,
      artifact: render ? render(task.trim()) : [...(skill.moves || [])],
      hasWorksheet: Boolean(render),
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
      ? "No lane was obvious, so assess customer demand, conversion, retention, capacity and collected cash before choosing a lever."
      : decision.mode === "full-team"
        ? "Full desk. Each skill does its job in pipeline order. Do not let the loudest one skip the offer."
        : decision.playbook
          ? `${byId[decision.primary].name} leads ${decision.playbook.title}. ${sections.length === 1 ? "One member is enough." : "The others stay in their lane."}`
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

function stepsFor(decision, sections) {
  if (decision.playbook?.steps?.length) return decision.playbook.steps;
  const steps = [];
  for (const section of sections) {
    for (const move of (section.moves || []).slice(0, 2)) steps.push(`${section.name}: ${move}`);
  }
  return steps;
}

export function buildPrompt(catalog, decision, task, sections, lessons) {
  const lines = [];
  const count = catalog.skills?.length || sections.length;
  lines.push(`You are the Dream Team desk. ${count} members. Call only the ones named here. The only score is revenue you can collect from a promise you can keep.`);
  lines.push(`Task: ${task.trim()}`);
  if (decision.playbook) lines.push(`Playbook: ${decision.playbook.id} — ${decision.playbook.title}`);
  lines.push(`Mode: ${decision.mode}. Lead: ${decision.primary}. Order: ${decision.ordered.join(" → ")}.`);
  lines.push("Why these members:");
  for (const section of sections) {
    const mark = section.id === decision.primary ? " (lead)" : "";
    lines.push(`- ${section.id}${mark}: ${section.why}`);
  }
  lines.push("Rules:");
  lines.push("- Internally, use each selected skill’s board voice to challenge a decision and say what would change it. Use neutral language where voice is UNKNOWN.");
  lines.push("- Outbound work belongs to the actual sender. Never sign, post or send as a member or imply their endorsement.");
  lines.push("- Do not invent proof, testimonials, scarcity, or income claims.");
  lines.push("- Honor opt-outs. Stop means stop.");
  lines.push("- For regulated products, verify claims, product status and channel eligibility with current authoritative sources.");
  lines.push("- Separate cash collected from signed work, pipeline and engagement. An intermediate metric is not revenue.");
  lines.push("- Earlier pipeline steps own the promise. Later steps only deliver it.");
  lines.push("- Label unknowns UNKNOWN. End with the action that happens today and the number you will watch.");
  if (decision.warnings?.length) {
    lines.push("Warnings:");
    for (const warning of decision.warnings) lines.push(`- ${warning}`);
  }
  const steps = stepsFor(decision, sections);
  if (steps.length) {
    lines.push("");
    lines.push("Do:");
    steps.forEach((step, index) => lines.push(`${index + 1}. ${step}`));
  }
  const produces = decision.playbook?.produces?.length
    ? decision.playbook.produces
    : ["The assets the task asked for", "The number you will watch"];
  lines.push("");
  lines.push("Produce:");
  for (const item of produces) lines.push(`- ${item}`);
  if (decision.principles?.length) {
    lines.push("");
    lines.push("Principles:");
    for (const item of decision.principles) lines.push(`- ${item.name}: ${item.line}`);
  }
  const learned = (lessons || []).slice(-3);
  if (learned.length) {
    lines.push("");
    lines.push("Already learned:");
    for (const lesson of learned) lines.push(`- ${lesson.text}`);
  }
  const insights = decision.insights || [];
  if (insights.length) {
    lines.push("");
    lines.push("Member notes:");
    for (const insight of insights) lines.push(`- ${insight.member}: ${insight.text}`);
  }
  lines.push("");
  lines.push(`Open only: ${sections.map((section) => `skills/${section.id}/SKILL.md`).join(", ")}`);
  lines.push("For citation checks only, open the selected member’s linked research entry. Cite URL and date. Leave unsupported claims UNKNOWN.");
  lines.push("Write the assets now.");
  return lines.join("\n");
}

export function attachLessons(decision, learning) {
  const insights = [];
  for (const id of decision.ordered || []) {
    const rows = (learning?.insights || []).filter((row) => {
      if (row.member !== id) return false;
      if (!row.taskType) return true;
      return (decision.intents || []).includes(row.taskType) || row.taskType === decision.playbook?.id;
    });
    const last = rows[rows.length - 1];
    if (last) insights.push(last);
  }
  return { ...decision, lessonBank: learning?.lessons || [], insights };
}
