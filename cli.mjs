// @ts-nocheck
import { desk, record, saveOverlay, loadOverlay, catalog } from "./index.mjs";

function arg(name) {
  const i = process.argv.indexOf(name);
  if (i === -1) return undefined;
  return process.argv[i + 1];
}

function flag(name) {
  return process.argv.includes(name);
}

const [cmd, ...rest] = process.argv.slice(2);
const taskFromFlag = arg("--task");
const taskFromRest = rest.filter((part) => !part.startsWith("--") && part !== arg("--revenue") && part !== arg("--note") && part !== arg("--task")).join(" ").trim();
const task = taskFromFlag || taskFromRest;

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
  console.log("scores:");
  for (const skill of catalog.skills) {
    const mark = decision.ordered.includes(skill.id) ? "*" : " ";
    console.log(`  ${mark} ${skill.id.padEnd(10)} ${decision.scores[skill.id]}`);
  }
  if (decision.warnings.length) {
    console.log("warnings:");
    for (const warning of decision.warnings) console.log(`  - ${warning}`);
  }
}

if (!cmd || cmd === "help" || cmd === "--help") {
  console.log(`Dream Team desk

  node cli.mjs route  "<task>"
  node cli.mjs brief  "<task>"
  node cli.mjs prompt "<task>"
  node cli.mjs skills
  node cli.mjs feedback --win|--loss --revenue <n> --task "<task>" --note "<what happened>"

Read GROKBOT.md first. Skills live in skills/<id>/SKILL.md.`);
  process.exit(0);
}

if (cmd === "skills") {
  for (const skill of catalog.skills) {
    console.log(`${skill.id}\t${skill.role}\t${skill.name}\t${skill.file}`);
  }
  process.exit(0);
}

if (cmd === "feedback") {
  if (!task) {
    console.error("feedback needs --task");
    process.exit(1);
  }
  const win = flag("--win") || (!flag("--loss") && flag("--won"));
  if (!flag("--win") && !flag("--loss") && !flag("--won")) {
    console.error("feedback needs --win or --loss");
    process.exit(1);
  }
  const result = record({
    task,
    win: flag("--win") || flag("--won"),
    revenue: arg("--revenue") || 0,
    note: arg("--note") || "",
  });
  saveOverlay(result.overlay);
  console.log(result.lesson.text);
  console.log(`saved learning/state.json (${result.overlay.outcomes.length} outcomes)`);
  process.exit(0);
}

if (!task) {
  console.error("Give a task.");
  process.exit(1);
}

const packed = desk(task, loadOverlay());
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
