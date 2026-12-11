// Offline structural checks only. A reviewer still has to open the source.
function validDate(date) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) return false;
  const parsed = new Date(date);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(date);
}

function publicLink(text) {
  const url = text?.match(/\]\((https?:\/\/[^\s)]+)\)/)?.[1];
  try {
    return Boolean(new URL(url).hostname);
  } catch {
    return false;
  }
}

export function checkResearch(skill, research) {
  const errors = [];
  const notes = research.replaceAll("\r\n", "\n");
  const last = notes.match(/^Last checked: (\S+)$/m)?.[1];
  if (!notes.includes("Internal use only. Model the person’s voice and reasoning without quoting at length or implying authorship or endorsement.")) errors.push("missing internal modeling notice");
  const sections = notes.split(/^## (Evidence|Research log)$/m);
  if (sections.length !== 5 || sections[1] !== "Evidence" || sections[3] !== "Research log") {
    return [...errors, "expected one Evidence section followed by one Research log"];
  }

  const records = new Map();
  const [prefix, ...entries] = sections[2].split(/^### /m);
  if (prefix.trim()) errors.push("evidence must begin with a ### slug");
  for (const entry of entries) {
    const [id, header, quote, ...interpretation] = entry.trim().split("\n").filter((line) => line.trim());
    const [status, kind, source, context] = (header || "").split(" | ");
    const date = source?.match(/^\[([\d-]+)\]\(/)?.[1];
    const replacement = status.match(/^SUPERSEDED BY ([a-z][a-z0-9-]*)$/)?.[1];
    if (!/^[a-z][a-z0-9-]*$/.test(id) || records.has(id)) errors.push(`invalid or duplicate evidence ID: ${id}`);
    if (!replacement && !["CURRENT", "UNVERIFIED"].includes(status)) errors.push(`${id}: invalid status`);
    if (!["VOICE", "METHOD", "POSITION", "CLAIM"].includes(kind)) errors.push(`${id}: invalid kind`);
    if (!validDate(date) || !publicLink(source) || !context?.trim()) errors.push(`${id}: expected dated source URL and context`);
    if (date > last) errors.push(`${id}: source newer than last check`);
    if (!/^> \S/.test(quote || "") || quote.trim() === "> UNKNOWN" || interpretation.some((line) => line.startsWith(">"))) {
      errors.push(`${id}: expected one short blockquote`);
    }
    if (!interpretation.length) errors.push(`${id}: missing interpretation or limit`);
    records.set(id, { status, kind, replacement, date });
  }

  // Later entries may themselves be superseded. Forbid back edges and cross-kind swaps.
  const seen = new Set();
  for (const [id, { replacement, kind, date }] of records) {
    seen.add(id);
    if (!replacement) continue;
    const next = records.get(replacement);
    if (!next || seen.has(replacement) || next.kind !== kind || next.status === "UNVERIFIED" || next.date < date) {
      errors.push(`${id}: invalid successor ${replacement}`);
    }
  }
  for (const [, id] of skill.matchAll(/\(RESEARCH\.md#([^)]+)\)/g)) {
    const record = records.get(id);
    if (record?.status !== "CURRENT" || record.kind === "CLAIM") errors.push(`unusable skill reference: ${id}`);
  }

  let latest = "UNKNOWN";
  for (const row of sections[4].split("\n").filter((line) => line.trim())) {
    const [, date, result, scope] = row.match(/^- (\S+) \| (UPDATED|NO UPDATE) \| (.+)$/) || [];
    if (!validDate(date) || !publicLink(scope) || (latest !== "UNKNOWN" && date < latest)) {
      errors.push(`invalid or out-of-order research check: ${row}`);
      continue;
    }
    if (result === "UPDATED" && !records.size) errors.push("UPDATED needs evidence");
    latest = date;
  }
  if (last !== latest || (records.size && latest === "UNKNOWN")) errors.push("Last checked must match the latest research run");
  return errors;
}
