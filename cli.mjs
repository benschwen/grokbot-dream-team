// @ts-nocheck
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { catalog } from "./catalog.mjs";
import { checkMembers, scaffoldMember } from "./engine/members.mjs";
import { buildReport } from "./engine/report.mjs";
import { statsFor } from "./engine/stats.mjs";
import { readEvents, replay } from "./engine/store.mjs";
import { acceptedRules, dataPaths, desk, handle, learningState, saveLearning } from "./index.mjs";

const ROOT = dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const flags = new Set();
  const opts = {};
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

function printDecision(packed) {
  const { decision } = packed;
  if (!decision.ok) {
    console.log(decision.blocked ? "BLOCKED" : "ERROR");
    console.log(decision.blockReason || decision.error);
    process.exit(decision.blocked ? 2 : 1);
  }
  console.log(`mode: ${decision.mode}`);
  console.log(`lead: ${decision.primary}`);
  console.log(`order: ${decision.ordered.join(" -> ")}`);
  console.log(`intents: ${decision.intents.join(", ") || "none"}`);
  if (decision.playbook) console.log(`playbook: ${decision.playbook.id}`);
  console.log("scores:");
  for (const skill of catalog.skills) {
    const mark = decision.ordered.includes(skill.id) ? "*" : " ";
    console.log(`  ${mark} ${skill.id.padEnd(10)} ${decision.scores[skill.id]}`);
  }
  console.log("why:");
  for (const id of decision.ordered) console.log(`  ${id}: ${decision.reasons[id]}`);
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
  node cli.mjs member new <id> --name "<Name>" --role "<Role>"
  node cli.mjs member check
  node cli.mjs learn rebuild

feedback also accepts --expected, --actual, and --members id,id
to say who the result belongs to. outcome is an alias of feedback.

Exit 0 means a brief. Exit 2 means the ethics rail refused the task.
Read GROKBOT.md and protocol/ETHICS.md. Do not retry a refusal with softer wording.`;

const { flags, opts, positionals } = parseArgs(process.argv.slice(2));
const [cmd, sub, ...rest] = positionals;
const paths = dataPaths();
const task = opts.task || (cmd === "member" || cmd === "rules" || cmd === "learn" ? "" : [sub, ...rest].filter(Boolean).join(" ")).trim();

if (!cmd || cmd === "help" || cmd === "--help" || flags.has("help")) {
  console.log(HELP);
  process.exit(0);
}

if (cmd === "skills" || cmd === "members") {
  for (const skill of catalog.skills) {
    const priors = Object.entries(skill.priors || {})
      .filter(([, value]) => value >= 0.7)
      .map(([key]) => key)
      .join(",");
    console.log(`${skill.id}\t${skill.role}\t${skill.name}\t${skill.file}\t${priors}`);
  }
  process.exit(0);
}

if (cmd === "playbooks") {
  for (const book of catalog.playbooks) {
    console.log(`${book.id}\t${book.lead}\t${(book.members || []).join(",")}\t${book.title}`);
  }
  process.exit(0);
}

if (cmd === "report") {
  const state = learningState(paths);
  console.log(buildReport(catalog, state, acceptedRules(paths)));
  process.exit(0);
}

if (cmd === "rules") {
  const action = sub;
  const id = rest[0];
  if (!action) {
    const state = learningState(paths);
    const pending = state.pendingRules || [];
    if (!pending.length) console.log("No pending rules.");
    for (const rule of pending) {
      console.log(`${rule.id}\t${rule.taskType}\t${rule.member}\t${rule.delta}`);
      console.log(`  ${rule.text}`);
    }
    process.exit(0);
  }
  if (action !== "accept" && action !== "dismiss") {
    console.error("rules accepts: list (default), accept <id>, dismiss <id>");
    process.exit(1);
  }
  if (!id) {
    console.error(`rules ${action} needs an id`);
    process.exit(1);
  }
  const result = handle({ mode: "rule", action, id, paths });
  if (!result.ok) {
    console.error(result.error);
    process.exit(1);
  }
  console.log(`${action} ${result.rule.id}`);
  console.log(result.rule.text);
  process.exit(0);
}

if (cmd === "member") {
  if (sub === "check") {
    const errors = checkMembers(catalog);
    if (!errors.length) {
      console.log(`ok ${catalog.skills.length} members, ${catalog.playbooks.length} playbooks`);
      process.exit(0);
    }
    for (const error of errors) console.error(`- ${error}`);
    process.exit(1);
  }
  if (sub === "new") {
    const id = rest[0];
    try {
      const dir = scaffoldMember(ROOT, { id, name: opts.name, role: opts.role });
      console.log(`created ${dir}`);
      console.log("Edit skills/" + id + "/member.json priors, triggers, principles, and playbook contributions.");
      console.log("The next route picks the member up. No registry edit.");
      process.exit(0);
    } catch (error) {
      console.error(error.message);
      process.exit(1);
    }
  }
  console.error("member accepts: new <id> --name --role, check");
  process.exit(1);
}

if (cmd === "insight") {
  if (!opts.member || !opts.note) {
    console.error("insight needs --member and --note");
    process.exit(1);
  }
  const result = handle({
    mode: "insight",
    member: opts.member,
    taskType: opts["task-type"] || opts.taskType,
    note: opts.note,
    paths,
  });
  console.log(`saved insight ${result.insight.id} for ${result.insight.member}`);
  process.exit(0);
}

if (cmd === "learn") {
  if (sub !== "rebuild") {
    console.error("learn accepts: rebuild");
    process.exit(1);
  }
  const events = readEvents(paths.events);
  const state = replay(catalog, events);
  saveLearning(state, paths);
  console.log(`rebuilt ${paths.state} from ${events.length} events`);
  process.exit(0);
}

if (cmd === "feedback" || cmd === "outcome") {
  if (!task) {
    console.error("feedback needs --task");
    process.exit(1);
  }
  const win = flags.has("win") || flags.has("won");
  const loss = flags.has("loss");
  if (!win && !loss) {
    console.error("feedback needs --win or --loss");
    process.exit(1);
  }
  if (!opts.note) console.error("Add a --note so the next route can learn. Weights still moved.");
  const skills = opts.members
    ? opts.members.split(",").map((item) => item.trim()).filter(Boolean)
    : undefined;
  const result = handle({
    mode: "feedback",
    task,
    win,
    revenue: opts.revenue || 0,
    note: opts.note || "",
    expected: opts.expected,
    actual: opts.actual,
    skills,
    paths,
  });
  console.log(result.lesson.text);
  if (result.suggestion) {
    console.log(`suggested rule ${result.suggestion.id}: ${result.suggestion.text}`);
  }
  const types = result.event.taskTypes || [];
  const members = result.event.members || [];
  for (const member of members) {
    for (const type of types) {
      const stats = statsFor(result.state.outcomes, member, type);
      console.log(`  ${member} on ${type}: ${stats.wins}W-${stats.losses}L`);
    }
  }
  console.log(`saved learning/state.json (${result.overlay.outcomes.length} outcomes)`);
  console.log(`saved learning/events.jsonl`);
  process.exit(0);
}

if (!task) {
  console.error("Give a task.");
  process.exit(1);
}

const packed = desk(task, undefined, paths);
if (cmd === "route") {
  printDecision(packed);
  process.exit(packed.decision.ok ? 0 : 1);
}
if (cmd === "prompt") {
  if (!packed.decision.ok) {
    console.log(packed.decision.blockReason || packed.decision.error);
    process.exit(2);
  }
  console.log(packed.prompt);
  process.exit(0);
}
if (cmd === "brief") {
  printDecision(packed);
  console.log("");
  console.log(packed.brief.summary);
  for (const section of packed.brief.sections) {
    console.log("");
    console.log(`# ${section.name} — ${section.role}`);
    console.log(section.why);
    console.log("Next moves:");
    for (const move of section.moves) console.log(`  - ${move}`);
  }
  if (packed.brief.lessons.length) {
    console.log("");
    console.log("Learned:");
    for (const lesson of packed.brief.lessons) console.log(`  - ${lesson.text}`);
  }
  process.exit(0);
}

console.error(`Unknown command: ${cmd}`);
process.exit(1);
