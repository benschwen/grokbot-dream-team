// @ts-nocheck
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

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
  mkdirSync(dir, { recursive: true });
  for (const file of ["member.json", "SKILL.md", "RESEARCH.md"]) {
    const raw = readFileSync(join(templateDir, file), "utf8");
    const next = raw.replaceAll("{{id}}", id).replaceAll("{{name}}", safeName).replaceAll("{{role}}", safeRole);
    writeFileSync(join(dir, file), next);
  }
  return dir;
}

export function checkMembers(catalog) {
  const errors = [];
  const ids = new Set();
  for (const skill of catalog.skills || []) {
    if (!skill.id) errors.push("a member is missing an id");
    if (ids.has(skill.id)) errors.push(`duplicate id ${skill.id}`);
    ids.add(skill.id);
    if (!skill.name) errors.push(`${skill.id || "member"} is missing a name`);
    if (!skill.role) errors.push(`${skill.id} is missing a role`);
    if (!Array.isArray(skill.triggers)) errors.push(`${skill.id} triggers must be a list`);
    for (const trigger of skill.triggers || []) {
      if (!trigger.term) errors.push(`${skill.id} has a trigger with no term`);
    }
    for (const [taskType, prior] of Object.entries(skill.priors || {})) {
      if (typeof prior !== "number" || prior < 0 || prior > 1) {
        errors.push(`${skill.id} prior for ${taskType} must be a number from 0 to 1`);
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
    if (!book.signals?.length) errors.push(`playbook ${book.id} has no signals`);
    if (!book.steps?.length) errors.push(`playbook ${book.id} has no steps`);
  }
  return errors;
}
