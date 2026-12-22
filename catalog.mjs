// @ts-nocheck
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    if (error && error.code === "ENOENT") return null;
    throw new Error(`Could not read ${path}: ${error.message}`);
  }
}

function loadSkills(root) {
  const dir = join(root, "skills");
  let names = [];
  try {
    names = readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    if (error && error.code === "ENOENT") return [];
    throw error;
  }
  const skills = [];
  for (const entry of names) {
    if (!entry.isDirectory() || entry.name.startsWith("_") || entry.name.startsWith(".")) continue;
    const path = join(dir, entry.name, "member.json");
    const raw = readJson(path);
    if (!raw) continue;
    const id = raw.id || entry.name;
    if (id !== entry.name) throw new Error(`${path} id is "${id}" but the directory is "${entry.name}"`);
    skills.push({
      id,
      name: raw.name || id,
      aliases: raw.aliases || [],
      role: raw.role || "",
      pipelineOrder: raw.pipelineOrder,
      stage: raw.stage || "",
      handoffTo: raw.handoffTo || [],
      semanticHints: raw.semanticHints || [],
      revenueJob: raw.revenueJob || "",
      handoff: raw.handoff || "",
      priorStrength: Number(raw.priorStrength ?? 4),
      sources: raw.sources || [],
      triggers: raw.triggers || [],
      negative: raw.negative || [],
      priors: raw.priors || {},
      principles: raw.principles || {},
      moves: raw.moves || [],
      file: `skills/${id}/SKILL.md`,
      research: `skills/${id}/RESEARCH.md`,
    });
  }
  skills.sort((a, b) => a.pipelineOrder - b.pipelineOrder || a.id.localeCompare(b.id));
  return skills;
}

function loadPlaybooks(root) {
  const dir = join(root, "playbooks");
  let names = [];
  try {
    names = readdirSync(dir);
  } catch (error) {
    if (error && error.code === "ENOENT") return [];
    throw error;
  }
  const books = [];
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    const book = readJson(join(dir, name));
    if (!book) continue;
    if (!book.id) book.id = name.replace(/\.json$/, "");
    books.push(book);
  }
  books.sort((a, b) => String(a.id).localeCompare(String(b.id)));
  return books;
}

/** Load the desk from each skills directory member.json and the playbooks directory. */
export function loadCatalog(root = HERE) {
  const skills = loadSkills(root);
  const playbooks = loadPlaybooks(root);
  const doctrine = readJson(join(root, "protocol", "doctrine.json")) || [];
  const intents = playbooks.map((book) => ({
    id: (book.taskTypes && book.taskTypes[0]) || book.id,
    label: book.label || book.title || book.id,
    terms: book.signals || [],
  }));
  return {
    root,
    name: "Dream Team",
    version: readJson(join(root, "package.json"))?.version ?? "3.0.0",
    goal: "Collect revenue from promises the business can keep.",
    pipeline: skills.map((skill) => skill.id),
    intents,
    doctrine: Array.isArray(doctrine) ? doctrine : doctrine.lessons || [],
    routing: Array.isArray(doctrine) ? {} : doctrine.routing || {},
    playbooks,
    skills,
  };
}

export const catalog = loadCatalog();
