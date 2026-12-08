import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, path);
}

export function readJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    if (error && error.code === "ENOENT") return fallback;
    throw error;
  }
}

export function readEvents(path) {
  if (!existsSync(path)) return [];
  const raw = readFileSync(path, "utf8");
  const events = [];
  const lines = raw.split(/\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    try {
      events.push(JSON.parse(line));
    } catch {
      throw new Error(`learning event line ${i + 1} is not valid JSON (${path})`);
    }
  }
  return events;
}

export function appendEvent(path, event) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  appendFileSync(path, JSON.stringify(event) + "\n", { mode: 0o600 });
}

export function loadRules(path) {
  const file = readJson(path, { rules: [] });
  return { rules: Array.isArray(file?.rules) ? file.rules : [] };
}

export function saveRules(path, rules) {
  writeJson(path, { rules });
}

export function filesStore(paths) {
  const location = (key) => {
    if (key === "overlay") return paths.state;
    if (key === "rules") return paths.rules;
    if (!/^[a-z][a-z-]*$/.test(key)) throw new Error("Invalid storage key.");
    return join(paths.data, key + ".json");
  };
  return {
    adapter: "files",
    get: (key) => readJson(location(key), null),
    put: (key, value) => writeJson(location(key), value),
    appendEvent(event) {
      appendEvent(event.kind === "invocation" ? paths.invocations : paths.events, event);
    },
    query({ kind, taskType } = {}) {
      const source = kind === "invocation" ? paths.invocations : paths.events;
      return readEvents(source).filter((event) =>
        (!kind || event.kind === kind) && (!taskType || (event.taskTypes || []).includes(taskType)));
    },
    loadEmbeddings(signature) {
      const saved = readJson(location("embeddings"), null);
      return saved?.signature === signature ? saved : null;
    },
    saveEmbeddings(signature, { chunks, idf }) {
      writeJson(location("embeddings"), { signature, idf, chunks: chunks.map((chunk) =>
        ({ ...chunk, vec: Array.from(chunk.vec) })) });
    },
    transaction: (operation) => operation(),
    close() {},
  };
}
