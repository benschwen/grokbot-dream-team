// @ts-nocheck
/** Shared term matching. Multi-word terms are phrases; single words use boundaries. */

export function hasTerm(text, term) {
  const hay = String(text || "").toLowerCase();
  const needle = String(term || "").toLowerCase().trim();
  if (!needle) return false;
  if (needle.includes(" ")) return hay.includes(needle);
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`, "i").test(hay);
}

export function taskTerms(task, limit = 6) {
  const stop = new Set([
    "this", "that", "with", "from", "they", "them", "have", "your", "about",
    "need", "want", "make", "more", "into", "just", "what", "when", "will",
    "than", "then", "their", "there", "would", "could", "should", "build",
  ]);
  const out = [];
  for (const raw of String(task || "").toLowerCase().split(/[^a-z0-9]+/)) {
    if (raw.length < 4 || stop.has(raw) || out.includes(raw)) continue;
    out.push(raw);
    if (out.length >= limit) break;
  }
  return out;
}
