import { readFileSync, writeFileSync } from "node:fs";
import { catalog } from "../catalog.mjs";

const { skills, playbooks, routing } = catalog;
const name = id => {
  const member = skills.find(s => s.id === id);
  if (!member) throw new Error(`Unknown roster member ${id}`);
  return member.name;
};
const joinNames = ids => ids.map(name).join(", ");
const first = playbooks.filter(book => book.leadFirst);
const files = {
  "demo/index.html": [
    `<p>One prompt. <b id="count">${skills.length}</b> specialists. <b id="books">${playbooks.length}</b> playbooks. Watch the router choose who works on your request and in what order.</p>`,
  ],
  "README.md": [
    `**${skills.length} members and ${playbooks.length} playbooks.** Use \`node cli.mjs members\` and \`node cli.mjs playbooks\` to inspect your checkout.`,
    "",
    "<details>",
    "<summary>Member procedures, evidence and playbook leads in pipeline order</summary>",
    "",
    "| Member | Decision | Playbooks led |",
    "| --- | --- | --- |",
    ...skills.map(s => {
      const books = playbooks.filter(b => b.lead === s.id).map(b => `[${b.id}](playbooks/${b.id}.json)`);
      return `| [${s.name}](${s.file}) · [evidence](${s.research}) | ${s.role} | ${books.join(", ") || "Specialist"} |`;
    }),
    "",
    "</details>",
  ],
  "entry/SYSTEM.md": [
    "Default working order",
    "",
    ...skills.map((s, i) => `${i + 1}. ${s.name} — ${s.role}`),
    "",
    "Move the lead to the front for these playbooks.",
    "",
    ...first.map(b => `- ${b.label} → ${name(b.lead)}`),
    "",
    `For an unclear revenue problem, ${name(routing.diagnoseLead)} leads diagnosis. Consult ${joinNames(routing.diagnoseMembers)} before recommending spend.`,
  ],
};

for (const [file, lines] of Object.entries(files)) {
  const path = new URL("../" + file, import.meta.url);
  const current = readFileSync(path, "utf8");
  const start = "<!-- catalog:start -->";
  const end = "<!-- catalog:end -->";
  const from = current.indexOf(start);
  const to = current.indexOf(end);
  if (from < 0 || to <= from) throw new Error(`Missing catalog markers in ${file}`);
  const next = current.slice(0, from) + [start, ...lines, end].join("\n") + current.slice(to + end.length);
  if (current === next) continue;
  if (process.argv.includes("--check")) {
    console.error(`${file} needs npm run docs:sync`);
    process.exitCode = 1;
  } else writeFileSync(path, next);
}
