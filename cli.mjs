import { statsFor } from "./engine/stats.mjs";
import { invoke, list } from "./index.mjs";

function parseArgs(argv) {
  const flags = new Set();
  const opts = Object.create(null);
  const positionals = [];
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const name = token.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) flags.add(name);
      else {
        opts[name] = next;
        i += 1;
      }
    } else positionals.push(token);
  }
  return { flags, opts, positionals };
}

function printDecision(packed, { explain } = {}) {
  const { decision } = packed;
  console.log(`mode: ${decision.mode}`);
  console.log(`lead: ${decision.primary}`);
  console.log(`order: ${decision.ordered.join(" -> ")}`);
  console.log(`intents: ${decision.intents.join(", ") || "none"}`);
  if (decision.playbook) console.log(`playbook: ${decision.playbook.id}`);
  console.log("scores:");
  for (const [id, score] of Object.entries(decision.scores)) {
    const mark = decision.ordered.includes(id) ? "*" : " ";
    console.log(`  ${mark} ${id.padEnd(10)} ${score}`);
  }
  console.log("why:");
  for (const id of decision.ordered) console.log(`  ${id}: ${decision.reasons[id]}`);
  if (explain) {
    for (const id of decision.ordered) {
      const part = decision.why[id];
      console.log(`  ${id}: ${part.stage}; picked ${part.picked.join(", ")}; ${JSON.stringify(part)}`);
    }
  }
  if (decision.warnings.length) {
    console.log("warnings:");
    for (const warning of decision.warnings) console.log(`  - ${warning}`);
  }
}

const HELP = `Dream Team desk

Route a task to the few members whose advice wins that kind of work,
then record what happened so the next route changes.

  node cli.mjs route   "<task>"
  node cli.mjs brief   "<task>"
  node cli.mjs prompt  "<task>"
  node cli.mjs skills
  node cli.mjs members
  node cli.mjs playbooks
  node cli.mjs report
  node cli.mjs feedback --win|--loss --revenue <n> --task "<task>" --note "<what happened>"
  node cli.mjs outcome  --win|--loss --revenue <n> --task "<task>" --note "<what happened>"
  node cli.mjs insight --member <id> --note "<what you learned>" [--task-type <id>]
  node cli.mjs rules
  node cli.mjs rules accept <id>
  node cli.mjs rules dismiss <id>
  node cli.mjs rules auto [--threshold 0.8]
  node cli.mjs member new <id> --name "<Name>" --role "<Role>"
  node cli.mjs member check
  node cli.mjs learn rebuild
  node cli.mjs track --kind post --platform <platform> --task "<task>" --expect views=1000
  node cli.mjs measure <id> --actual views=230
  node cli.mjs export --public
  node cli.mjs trends scan
  node cli.mjs trends list [--query <text>] [--source <id>] [--new-since <ISO timestamp>]
  node cli.mjs embed reindex
  node cli.mjs search semantic "<task>"
  node cli.mjs fn list
  node cli.mjs fn call <name> --json '{...}'

feedback also accepts --expected, --actual, and --members id,id
to say who the result belongs to. outcome is an alias of feedback.

Exit 0 means a brief. Exit 2 means the ethics rail refused the task.
Read GROKBOT.md and protocol/ETHICS.md. Do not retry a refusal with softer wording.`;

function printBrief(packed) {
  printDecision(packed);
  console.log("");
  console.log(packed.brief.summary);
  for (const section of packed.brief.sections) {
    console.log("");
    console.log(`# ${section.name} — ${section.role}`);
    console.log(section.why);
    console.log("Next moves:");
    for (const move of section.moves) console.log(`  - ${move}`);
    if (section.hasWorksheet) {
      const [title, ...steps] = section.artifact;
      console.log(title);
      for (const step of steps) console.log(`  - ${step}`);
    }
  }
  if (packed.brief.lessons.length) {
    console.log("");
    console.log("Learned:");
    for (const lesson of packed.brief.lessons) console.log(`  - ${lesson.text}`);
  }
}

function printFeedback(result) {
  console.log(result.lesson.text);
  if (result.suggestion) console.log(`suggested rule ${result.suggestion.id}: ${result.suggestion.text}`);
  for (const member of result.event.members || []) {
    for (const type of result.event.taskTypes || []) {
      const stats = statsFor(result.state.outcomes, member, type);
      console.log(`  ${member} on ${type}: ${stats.wins}W-${stats.losses}L`);
    }
  }
  if (result.adapter === "files") {
    console.log(`saved learning/state.json (${result.overlay.outcomes.length} outcomes)`);
    console.log("saved learning/events.jsonl");
  } else {
    console.log(`saved private SQLite learning (${result.overlay.outcomes.length} outcomes)`);
  }
}

const views = {
  route: printDecision,
  brief: printBrief,
  prompt: ({ prompt }) => console.log(prompt),
  feedback: printFeedback,
  insight: ({ insight }) => console.log(`saved insight ${insight.id} for ${insight.member}`),
  report: (report) => console.log(report),
  "rules.list": (pending) => {
    if (!pending.length) console.log("No pending rules.");
    for (const rule of pending) {
      console.log(`${rule.id}\t${rule.taskType}\t${rule.member}\t${rule.delta}`);
      console.log(`  ${rule.text}`);
    }
  },
  "rules.accept": ({ rule }) => console.log(`accept ${rule.id}\n${rule.text}`),
  "rules.auto": ({ accepted }) => {
    for (const rule of accepted) console.log(`accept ${rule.id}
${rule.text}`);
    if (!accepted.length) console.log("No rules met the confidence threshold.");
  },
  "rules.dismiss": ({ rule }) => console.log(`dismiss ${rule.id}\n${rule.text}`),
  "member.new": ({ dir, id }) => {
    console.log(`created ${dir}`);
    console.log(`Edit skills/${id}/member.json priors, triggers, principles, and playbook contributions.`);
    console.log("The next route picks the member up. No registry edit.");
  },
  "member.check": ({ errors, memberCount, playbookCount }) => {
    if (!errors.length) console.log(`ok ${memberCount} members, ${playbookCount} playbooks`);
    for (const error of errors) console.error(`- ${error}`);
    return errors.length ? 1 : 0;
  },
  "member.list": (members) => {
    for (const skill of members) {
      const priors = Object.keys(skill.priors || {}).filter((type) => skill.priors[type] >= 0.7).join(",");
      console.log(`${skill.id}\t${skill.role}\t${skill.name}\t${skill.file}\t${priors}`);
    }
  },
  "playbook.list": (books) => {
    for (const book of books) console.log(`${book.id}\t${book.lead}\t${(book.members || []).join(",")}\t${book.title}`);
  },
  track: ({ artifact }) => console.log(`tracked ${artifact.id} (${artifact.expectedMetric}=${artifact.expectedValue})`),
  measure: ({ artifact, feedback, repeated }) => {
    console.log(`${artifact.id} ${artifact.status}: ${artifact.expectedMetric}=${artifact.actualValue}`);
    if (!repeated && feedback?.suggestion) console.log(`suggested rule ${feedback.suggestion.id}: ${feedback.suggestion.text}`);
  },
  "export.public": ({ jsonl }) => { process.stdout.write(jsonl); },
  "trends.scan": ({ added, total, sources, successfulSources }) => {
    console.log(`Collected ${added} new signals; ${total} stored.`);
    for (const source of sources) {
      console.log(`${source.name}: ${source.error ? `FAILED (${source.error})` : "ok"}`);
    }
    console.log("Signals are leads for research. Read the source and verify relevance before acting.");
    return successfulSources ? 0 : 1;
  },
  "trends.list": ({ entries, sources, scanned }) => {
    if (!scanned) return console.log("No scan yet. Run: node cli.mjs trends scan");
    for (const source of sources) {
      console.log(`source: ${source.name} | last success ${source.lastSuccess || "never"}${source.error ? ` | FAILED: ${source.error}` : ""}`);
    }
    for (const entry of entries) {
      console.log(`
${entry.title}
  ${entry.source} | published ${entry.publishedAt || "unknown"} | first seen ${entry.firstSeen}
  ${entry.url || "No link"}`);
    }
  },
  "embed.reindex": ({ chunks, provider }) => console.log(`indexed ${chunks} chunks (${provider})`),
  "search.semantic": (rows) => {
    for (const row of rows) console.log(`${row.ownerType}	${row.ownerId}	${row.score.toFixed(3)}	${row.text}`);
  },
  "learn.rebuild": ({ path, events }) => console.log(`rebuilt ${path} from ${events.length} events`),
};

const aliases = new Map([
  ["skills", "member.list"], ["members", "member.list"], ["playbooks", "playbook.list"],
  ["outcome", "feedback"], ["rules", "rules.list"],
]);

function command({ flags, opts, positionals: [cmd, sub, ...rest] }) {
  const task = (opts.task || [sub, ...rest].filter(Boolean).join(" ")).trim();
  if (["route", "prompt", "brief"].includes(cmd)) {
    if (!task) throw new Error("Give a task.");
    return [cmd, { task }];
  }
  if (cmd === "feedback" || cmd === "outcome") {
    if (!task) throw new Error("feedback needs --task");
    const win = flags.has("win") || flags.has("won");
    if (!win && !flags.has("loss")) throw new Error("feedback needs --win or --loss");
    const args = { task, win, revenue: Number(opts.revenue || 0), note: opts.note || "" };
    if (opts.expected !== undefined) args.expected = opts.expected;
    if (opts.actual !== undefined) args.actual = opts.actual;
    if (opts.members) args.skills = opts.members.split(",").map((id) => id.trim()).filter(Boolean);
    return ["feedback", args];
  }
  if (cmd === "insight") {
    if (!opts.member || !opts.note) throw new Error("insight needs --member and --note");
    const args = { member: opts.member, note: opts.note };
    const taskType = opts["task-type"] || opts.taskType;
    if (taskType) args.taskType = taskType;
    return ["insight", args];
  }
  if (cmd === "track") {
    const args = { kind: opts.kind, platform: opts.platform, task: opts.task, expect: opts.expect };
    if (opts["loss-ratio"]) args.lossRatio = Number(opts["loss-ratio"]);
    if (opts.direction) args.direction = opts.direction;
    if (opts["evaluate-at"]) args.evaluateAt = opts["evaluate-at"];
    if (opts.members) args.members = opts.members.split(",").map((id) => id.trim()).filter(Boolean);
    return ["track", args];
  }
  if (cmd === "measure") {
    const args = { id: sub, actual: opts.actual };
    if (opts.note) args.note = opts.note;
    return ["measure", args];
  }
  if (cmd === "export") {
    if (!flags.has("public")) throw new Error("Pass --public to export anonymized learning.");
    return ["export.public", { public: true }];
  }
  if (cmd === "trends" && sub === "list") {
    const args = {};
    if (opts.query) args.query = opts.query;
    if (opts.source) args.source = opts.source;
    if (opts["new-since"]) args.newSince = opts["new-since"];
    if (opts.limit) args.limit = Number(opts.limit);
    return ["trends.list", args];
  }
  if (cmd === "search" && sub === "semantic") {
    return ["search.semantic", { task: (opts.task || rest.join(" ")).trim() }];
  }
  if (cmd === "member" && sub === "new") {
    const args = { id: rest[0] };
    if (opts.name !== undefined) args.name = opts.name;
    if (opts.role !== undefined) args.role = opts.role;
    return ["member.new", args];
  }
  if (cmd === "rules" && sub === "auto") return ["rules.auto", opts.threshold ? { threshold: Number(opts.threshold) } : {}];
  if (cmd === "rules" && ["accept", "dismiss"].includes(sub)) return [`rules.${sub}`, { id: rest[0] }];
  if (["member", "learn", "rules", "embed", "trends"].includes(cmd) && sub) {
    const name = `${cmd}.${sub}`;
    if (Object.hasOwn(views, name)) return [name, {}];
    throw new Error(`Unknown command: ${cmd} ${sub}`);
  }
  const name = aliases.get(cmd) || cmd;
  if (Object.hasOwn(views, name)) return [name, {}];
  throw new Error(`Unknown command: ${cmd}`);
}

function run(argv) {
  const parsed = parseArgs(argv);
  const [cmd, sub, fn] = parsed.positionals;
  if (!cmd || cmd === "help" || parsed.flags.has("help")) {
    console.log(HELP);
    return 0;
  }
  if (cmd === "fn" && sub === "list") {
    for (const entry of list()) console.log(`${entry.name}\t${entry.version}\t${entry.sideEffects}\t${entry.description}`);
    return 0;
  }
  if (cmd === "fn" && sub !== "call") throw new Error("fn accepts: list, call <name> --json '{...}'");
  const generic = cmd === "fn" && sub === "call";
  if (generic && !fn) throw new Error("fn call needs a function name");
  const [name, args] = generic ? [fn, JSON.parse(parsed.opts.json ?? "{}")] : command(parsed);
  const result = invoke(name, args);
  if (generic) console.log(JSON.stringify(result));
  if (!result.ok) {
    if (result.code === "REFUSED") {
      if (!generic) {
        if (["route", "brief"].includes(name)) console.log("BLOCKED");
        console.log(result.message);
      }
      return 2;
    }
    if (!generic) console.error(result.message);
    return 1;
  }
  if (generic) return 0;
  if (name === "feedback" && !args.note) console.error("Add a --note so the next route can learn. Weights still moved.");
  return views[name](result.data, { explain: parsed.flags.has("explain") }) || 0;
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
