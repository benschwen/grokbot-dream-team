import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const DIM = 2048;
const INDEX_VERSION = 2;
const STOP = new Set("a an and are at be by can for from how i is it my of on or our so that the they this to we when who with you".split(" "));
const CONCEPTS = [
  [/\b(?:no one (?:answers|picks up)|nobody (?:answers|picks up)|never (?:answer|pick up)\w*|miss(?:ed|ing) (?:phone )?calls?|unanswered (?:phone )?calls?|(?:go|goes|going) to voicemail)\b/g, "call coverage missed ring"],
  [/\b(?:phones?|calls?|calling|dials?|dialing|ring(?:s|ing)?|voicemail)\b/g, "phone"],
  [/\b(?:prospects?|inquir(?:y|ies)|leads?|inbound)\b/g, "inquiry"],
  [/\b(?:speed[ -]to[ -]lead|first (?:touch|contact|response)|rapid response|prompt response)\b/g, "initial response"],
  [/\b(?:reply|replies|answer(?:s|ed|ing)?|respond(?:s|ed|ing)?)\b/g, "response"],
  [/\b(?:follow[ -]?up|callback|call back|return the call)\b/g, "callback"],
  [/\b(?:stop (?:buying|subscribing)|cancel(?:s|led|ing)?|churn(?:s|ed|ing)?)\b/g, "retention"],
  [/\b(?:free trial|sample|test run|pilot)\b/g, "trial"],
  [/\b(?:discount|cost|prices?|pricing|fees?)\b/g, "price"],
  [/\b(?:intro(?:duction)?|first sentence|opening line|opening seconds|hook)\b/g, "opening"],
];

function hash(text) {
  return createHash("sha256").update(text).digest("hex");
}

function terms(text) {
  let normalized = String(text).normalize("NFKC").toLowerCase();
  for (const [pattern, concept] of CONCEPTS) normalized = normalized.replace(pattern, concept);
  const words = normalized.match(/[\p{L}\p{N}]+/gu) || [];
  const counts = new Map();
  const add = (key, weight) => counts.set(key, (counts.get(key) || 0) + weight);
  for (const word of words) {
    if (STOP.has(word) || word.length < 2) continue;
    add(`w:${word}`, 2);
    const padded = `^${word}$`;
    for (const size of [3, 4]) {
      for (let start = 0; start + size <= padded.length; start++) add(padded.slice(start, start + size), 0.5);
    }
  }
  return counts;
}

function bucket(key) {
  let code = 2166136261;
  for (let i = 0; i < key.length; i++) code = Math.imul(code ^ key.charCodeAt(i), 16777619);
  return code >>> 0;
}

function vector(counts, idf, documents) {
  const vec = new Float32Array(DIM);
  for (const [key, count] of counts) {
    const value = bucket(key);
    const weight = (1 + Math.log((documents + 1) / ((idf.get(key) || 0) + 1))) * Math.log1p(count);
    vec[value % DIM] += value & 1024 ? -weight : weight;
  }
  const magnitude = Math.hypot(...vec);
  if (magnitude) for (let i = 0; i < vec.length; i++) vec[i] /= magnitude;
  return vec;
}

export const localEmbeddings = { name: "local", terms, vector };

export function skillForRetrieval(catalog, member) {
  if (!catalog.root || !member.file) return "";
  try {
    // Voice and position updates must not change routing vocabulary or corpus weights.
    return readFileSync(join(catalog.root, member.file), "utf8")
      .split(/\n(?=#{1,2}\s)/)
      .filter((section) => !/^## At the board\s*$/m.test(section))
      .join("\n");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return "";
  }
}

function chunksFor(catalog) {
  const rows = [];
  function add(ownerType, ownerId, sections) {
    let chunk = 0;
    for (const section of sections) {
      const words = String(section).trim().split(/\s+/);
      if (!words[0]) continue;
      for (let offset = 0; offset < words.length; offset += 200) {
        const text = words.slice(offset, offset + 200).join(" ");
        rows.push({ ownerType, ownerId, chunk: chunk++, text, hash: hash(text) });
      }
    }
  }
  for (const member of catalog.skills) {
    add("member", member.id, [
      member.revenueJob, ...(member.semanticHints || []), ...Object.values(member.principles || {}),
      ...(member.moves || []), ...skillForRetrieval(catalog, member).split(/\n(?=#{1,4}\s)/),
    ].filter(Boolean));
  }
  for (const book of catalog.playbooks || []) {
    add("playbook", book.id, [book.title, ...(book.semanticHints || []), ...(book.steps || [])]);
  }
  return rows;
}

const indexes = new WeakMap();

export function semanticIndex(catalog, { store, force = false, provider = localEmbeddings } = {}) {
  if (!force && indexes.has(catalog)) return indexes.get(catalog);
  const rows = chunksFor(catalog);
  const signature = hash(JSON.stringify([INDEX_VERSION, provider.name,
    rows.map(({ ownerType, ownerId, chunk, hash }) => [ownerType, ownerId, chunk, hash])]));
  const stored = store?.loadEmbeddings?.(signature);
  if (stored) {
    const index = { ...stored, idf: new Map(stored.idf), provider, signature };
    indexes.set(catalog, index);
    return index;
  }
  const counts = rows.map(({ text }) => provider.terms(text));
  const idf = new Map();
  for (const terms of counts) for (const term of terms.keys()) idf.set(term, (idf.get(term) || 0) + 1);
  const chunks = rows.map((row, i) => ({ ...row, vec: provider.vector(counts[i], idf, rows.length) }));
  const index = { chunks, idf, provider, signature };
  indexes.set(catalog, index);
  return index;
}

export function rebuildSemantic(catalog, store) {
  const index = semanticIndex(catalog, { store, force: true });
  store.saveEmbeddings(index.signature, { chunks: index.chunks, idf: [...index.idf] });
  store.indexCatalog?.(catalog);
  return { chunks: index.chunks.length, provider: index.provider.name };
}

export function semanticMatches(index, task) {
  const query = index.provider.vector(index.provider.terms(task), index.idf, index.chunks.length);
  const best = { member: new Map(), playbook: new Map() };
  for (const { ownerType, ownerId, chunk, text, vec } of index.chunks) {
    let score = 0;
    for (let i = 0; i < query.length; i++) score += query[i] * vec[i];
    if (score > (best[ownerType].get(ownerId)?.score ?? 0)) {
      best[ownerType].set(ownerId, { ownerType, ownerId, chunk, text, score });
    }
  }
  return best;
}
