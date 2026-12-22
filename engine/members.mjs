// @ts-nocheck
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkResearch } from "./research.mjs";

const ID_RE = /^[a-z][a-z0-9-]{1,40}$/;

export function scaffoldMember(root, { id, name, role }) {
  if (!ID_RE.test(String(id || ""))) {
    throw new Error("Member id must be a lowercase slug, for example ogilvy.");
  }
  const safeName = String(name || "").trim();
  const safeRole = String(role || "").trim();
  if (!safeName) throw new Error("Pass --name \"Full Name\".");
  if (!safeRole) throw new Error("Pass --role \"What they decide\".");
  const dir = join(root, "skills", id);
  if (existsSync(dir)) throw new Error(`skills/${id} already exists.`);
  const templateDir = join(root, "skills", "_template");
  const files = new Map();
  for (const file of ["member.json", "SKILL.md", "RESEARCH.md"]) {
    const raw = readFileSync(join(templateDir, file), "utf8");
    if (file === "member.json") {
      const member = JSON.parse(raw.replaceAll("{{id}}", id));
      files.set(file, JSON.stringify({ ...member, id, name: safeName, role: safeRole }, null, 2) + "\n");
    } else {
      files.set(file, raw.replace(/{{(id|name|role)}}/g, (_, field) => ({ id, name: safeName, role: safeRole })[field]));
    }
  }
  mkdirSync(dir);
  for (const [file, body] of files) writeFileSync(join(dir, file), body);
  return dir;
}

export const STAGES = ["strategy", "offer", "copy", "funnel", "content", "sales", "follow-through"];

export function checkMembers(catalog) {
  const errors = [];
  const ids = new Set();
  for (const skill of catalog.skills || []) {
    if (!ID_RE.test(skill.id)) errors.push(`invalid member id: ${skill.id}`);
    if (ids.has(skill.id)) errors.push(`duplicate id ${skill.id}`);
    ids.add(skill.id);
    if (!skill.name) errors.push(`${skill.id || "member"} is missing a name`);
    if (!skill.role) errors.push(`${skill.id} is missing a role`);
    if (catalog.root && skill.file && skill.research) {
      const paths = [skill.file, skill.research].map((file) => join(catalog.root, file));
      if (paths.every((path) => existsSync(path))) {
        const [procedure, research] = paths.map((path) => readFileSync(path, "utf8"));
        for (const error of checkResearch(procedure, research)) errors.push(skill.id + ": " + error);
      } else errors.push(skill.id + " needs SKILL.md and RESEARCH.md");
    }
    if (skill.aliases != null && (!Array.isArray(skill.aliases) ||
        skill.aliases.some(name => typeof name !== "string" || !/[\p{L}\p{N}]/u.test(name)))) {
      errors.push(`${skill.id} has invalid aliases`);
    }
    if (!Number.isFinite(skill.pipelineOrder)) errors.push(`${skill.id} has an invalid pipelineOrder`);
    if (!STAGES.includes(skill.stage)) errors.push(`${skill.id} has an invalid stage`);
    if (!skill.handoff?.trim()) errors.push(`${skill.id} is missing a handoff`);
    for (const field of ["moves", "sources"]) {
      if (!Array.isArray(skill[field]) || !skill[field].length) errors.push(`${skill.id} needs ${field}`);
    }
    if (!Array.isArray(skill.triggers) || !skill.triggers.every((trigger) => trigger?.term && Number.isFinite(trigger.w))) {
      errors.push(`${skill.id} has invalid triggers`);
    }
    for (const [taskType, prior] of Object.entries(skill.priors || {})) {
      if (typeof prior !== "number" || prior < 0 || prior > 1) {
        errors.push(`${skill.id} prior for ${taskType} must be a number from 0 to 1`);
      }
    }
  }
  const pipeline = [...catalog.skills].sort((a, b) => a.pipelineOrder - b.pipelineOrder || a.id.localeCompare(b.id));
  const positions = new Map(pipeline.map(({ id }, index) => [id, index]));
  for (const skill of pipeline) {
    if (!Array.isArray(skill.handoffTo)) {
      errors.push(`${skill.id} handoffTo must be a list`);
      continue;
    }
    for (const id of skill.handoffTo) {
      if (!positions.has(id) || positions.get(id) <= positions.get(skill.id)) {
        errors.push(`${skill.id} must hand off to a later member, received ${id}`);
      }
    }
  }
  const books = catalog.playbooks || [];
  const bookIds = new Set(books.map((book) => book.id));
  for (const skill of catalog.skills || []) {
    for (const key of Object.keys(skill.principles || {})) {
      if (!bookIds.has(key)) errors.push(`${skill.id} has a principle for unknown playbook ${key}`);
    }
  }
  for (const book of books) {
    if (!book.lead || !ids.has(book.lead)) errors.push(`playbook ${book.id} lead is not a registered member`);
    for (const member of book.members || []) {
      if (!ids.has(member)) errors.push(`playbook ${book.id} lists unknown member ${member}`);
    }
    if (!book.stages?.length || !book.stages.every((stage) => pipeline.some((member) => member.stage === stage))) {
      errors.push(`playbook ${book.id} has invalid or uncovered stages`);
    }
    if (!book.signals?.length) errors.push(`playbook ${book.id} has no signals`);
    if (!book.steps?.length) errors.push(`playbook ${book.id} has no steps`);
  }
  return errors;
}
