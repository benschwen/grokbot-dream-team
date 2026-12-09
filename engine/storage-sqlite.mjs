import { randomUUID } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const schema = `
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, json TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS members (id TEXT PRIMARY KEY, name TEXT, role TEXT, pipeline_order INTEGER, prior_strength REAL, json TEXT);
  CREATE TABLE IF NOT EXISTS playbooks (id TEXT PRIMARY KEY, lead TEXT, json TEXT);
  CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, ts TEXT, kind TEXT, task TEXT, task_type TEXT, members TEXT,
    win INTEGER, revenue REAL, expected TEXT, actual TEXT, note TEXT, json TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS events_kind_ts ON events(kind, ts);
  CREATE INDEX IF NOT EXISTS events_task_type ON events(task_type);
  CREATE TABLE IF NOT EXISTS event_types (event_id TEXT, task_type TEXT, PRIMARY KEY(event_id, task_type));
  CREATE INDEX IF NOT EXISTS event_types_task_type ON event_types(task_type, event_id);
  CREATE TRIGGER IF NOT EXISTS events_index_types AFTER INSERT ON events BEGIN
    INSERT OR IGNORE INTO event_types
      SELECT new.id, value FROM json_each(new.json, '$.taskTypes') WHERE type = 'text';
  END;
  CREATE TABLE IF NOT EXISTS outcomes (id TEXT, ts TEXT, task_type TEXT, member TEXT, win INTEGER,
    revenue REAL, expected TEXT, actual TEXT, PRIMARY KEY(id, member, task_type));
  CREATE INDEX IF NOT EXISTS outcomes_member_task ON outcomes(member, task_type);
  CREATE TABLE IF NOT EXISTS pair_stats (a TEXT, b TEXT, task_type TEXT, wins INTEGER,
    losses INTEGER, PRIMARY KEY(a, b, task_type));
  CREATE TABLE IF NOT EXISTS lessons (id TEXT PRIMARY KEY, member TEXT, task_type TEXT, kind TEXT, delta REAL, when_terms TEXT, ts TEXT);
  CREATE INDEX IF NOT EXISTS lessons_member ON lessons(member);
  CREATE TABLE IF NOT EXISTS rules (id TEXT PRIMARY KEY, status TEXT, json TEXT);
  CREATE TABLE IF NOT EXISTS embeddings (owner_type TEXT, owner_id TEXT, chunk INTEGER, dim INTEGER,
    vec BLOB, hash TEXT, json TEXT, PRIMARY KEY(owner_type, owner_id, chunk));
  CREATE TABLE IF NOT EXISTS invocations (id TEXT PRIMARY KEY, ts TEXT, fn TEXT, ms INTEGER, ok INTEGER);
  CREATE VIRTUAL TABLE IF NOT EXISTS fts_members USING fts5(id UNINDEXED, body);
`;

const artifactsSchema = `
  CREATE TABLE IF NOT EXISTS artifacts (id TEXT PRIMARY KEY, kind TEXT, platform TEXT, task_type TEXT, members TEXT,
    expected_metric TEXT, expected_value REAL, actual_value REAL, measured_at TEXT, status TEXT);
  CREATE TRIGGER IF NOT EXISTS events_index_artifacts AFTER INSERT ON events
    WHEN new.kind IN ('artifact', 'measurement') BEGIN
    INSERT OR REPLACE INTO artifacts
      SELECT json_extract(new.json, '$.artifact.id'), json_extract(new.json, '$.artifact.kind'),
        json_extract(new.json, '$.artifact.platform'), json_extract(new.json, '$.artifact.taskTypes[0]'),
        json_extract(new.json, '$.artifact.members'), json_extract(new.json, '$.artifact.expectedMetric'),
        json_extract(new.json, '$.artifact.expectedValue'), json_extract(new.json, '$.artifact.actualValue'),
        json_extract(new.json, '$.artifact.measuredAt'), json_extract(new.json, '$.artifact.status');
  END;
`;

function enableWal(db) {
  // Simultaneous first opens can race on the journal-mode change, which may
  // return SQLITE_BUSY immediately even with busy_timeout configured.
  const deadline = Date.now() + 5000;
  const sleeper = new Int32Array(new SharedArrayBuffer(4));
  for (;;) {
    try {
      db.exec("PRAGMA journal_mode = WAL;");
      return;
    } catch (error) {
      if ((error.errcode & 0xff) !== 5 || Date.now() >= deadline) throw error;
      Atomics.wait(sleeper, 0, 0, 20);
    }
  }
}

export function sqliteStore(paths, DatabaseSync) {
  mkdirSync(paths.data, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(paths.database);
  try {
    chmodSync(paths.database, 0o600);
    db.exec("PRAGMA busy_timeout = 5000;");
    const version = db.prepare("PRAGMA user_version").get().user_version;
    if (version < 2) {
      if (version === 0) enableWal(db);
      db.exec("BEGIN IMMEDIATE;");
      if (version === 0) db.exec(schema);
      db.exec(artifactsSchema);
      db.exec("PRAGMA user_version = 2; COMMIT;");
    }
  } catch (error) {
    db.close();
    throw error;
  }
  const get = db.prepare("SELECT json FROM settings WHERE key = ?");
  const put = db.prepare("INSERT INTO settings VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET json = excluded.json");
  const insert = db.prepare("INSERT OR IGNORE INTO events VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  const log = db.prepare("INSERT OR IGNORE INTO invocations VALUES (?, ?, ?, ?, ?)");

  return {
    adapter: "sqlite",
    get: (key) => JSON.parse(get.get(key)?.json ?? "null"),
    put: (key, value) => put.run(key, JSON.stringify(value)),
    appendEvent(event) {
      const id = event.id || randomUUID();
      if (event.kind === "invocation") {
        log.run(id, event.at, event.fn, event.ms, Number(event.ok));
        return;
      }
      const types = event.taskTypes || [];
      insert.run(id, event.at ?? null, event.kind, event.task ?? null, types[0] ?? null,
        JSON.stringify(event.members || []), event.win == null ? null : Number(event.win), event.revenue ?? null,
        event.expected == null ? null : String(event.expected), event.actual == null ? null : String(event.actual),
        event.note ?? null, JSON.stringify({ ...event, id }));
    },
    query({ kind, taskType } = {}) {
      if (kind === "invocation") {
        return db.prepare("SELECT * FROM invocations ORDER BY rowid").all().map(({ id, ts, fn, ms, ok }) =>
          ({ id, at: ts, kind, fn, ms, ok: Boolean(ok) }));
      }
      const filters = [];
      const values = [];
      if (kind) {
        filters.push("events.kind = ?");
        values.push(kind);
      }
      if (taskType) {
        filters.push("events.id IN (SELECT event_id FROM event_types WHERE task_type = ?)");
        values.push(taskType);
      }
      const where = filters.length ? " WHERE " + filters.join(" AND ") : "";
      return db.prepare("SELECT json FROM events" + where + " ORDER BY rowid").all(...values)
        .map(({ json }) => JSON.parse(json));
    },
    transaction(operation) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const value = operation();
        db.exec("COMMIT");
        return value;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    loadEmbeddings(signature) {
      const metadata = JSON.parse(get.get("embeddings")?.json ?? "null");
      if (metadata?.signature !== signature) return null;
      const chunks = db.prepare("SELECT vec, json FROM embeddings ORDER BY rowid").all().map(({ vec, json }) => {
        const aligned = Uint8Array.from(vec);
        return { ...JSON.parse(json), vec: new Float32Array(aligned.buffer) };
      });
      return { chunks, idf: metadata.idf };
    },
    saveEmbeddings(signature, { chunks, idf }) {
      db.exec("DELETE FROM embeddings");
      const add = db.prepare("INSERT INTO embeddings VALUES (?, ?, ?, ?, ?, ?, ?)");
      for (const { vec, ...chunk } of chunks) {
        const bytes = new Float32Array(vec);
        add.run(chunk.ownerType, chunk.ownerId, chunk.chunk, bytes.length, Buffer.from(bytes.buffer),
          chunk.hash, JSON.stringify(chunk));
      }
      put.run("embeddings", JSON.stringify({ signature, idf }));
    },
    indexCatalog(catalog) {
      db.exec("DELETE FROM members; DELETE FROM playbooks; DELETE FROM fts_members;");
      const addMember = db.prepare("INSERT INTO members VALUES (?, ?, ?, ?, ?, ?)");
      const addBook = db.prepare("INSERT INTO playbooks VALUES (?, ?, ?)");
      const fts = db.prepare("INSERT INTO fts_members VALUES (?, ?)");
      for (const member of catalog.skills) {
        addMember.run(member.id, member.name, member.role, member.pipelineOrder ?? null, member.priorStrength, JSON.stringify(member));
        let body = "";
        if (catalog.root) {
          try {
            body = readFileSync(join(catalog.root, member.file), "utf8");
          } catch (error) {
            if (error.code !== "ENOENT") throw error;
          }
        }
        fts.run(member.id, [body, ...Object.values(member.principles), ...member.moves].join("\n"));
      }
      for (const book of catalog.playbooks) addBook.run(book.id, book.lead, JSON.stringify(book));
    },
    rebuildArtifacts() {
      db.exec(`DELETE FROM artifacts;
        INSERT OR REPLACE INTO artifacts
          SELECT json_extract(json, '$.artifact.id'), json_extract(json, '$.artifact.kind'),
            json_extract(json, '$.artifact.platform'), json_extract(json, '$.artifact.taskTypes[0]'),
            json_extract(json, '$.artifact.members'), json_extract(json, '$.artifact.expectedMetric'),
            json_extract(json, '$.artifact.expectedValue'), json_extract(json, '$.artifact.actualValue'),
            json_extract(json, '$.artifact.measuredAt'), json_extract(json, '$.artifact.status')
          FROM events WHERE kind IN ('artifact', 'measurement') ORDER BY rowid;`);
    },
    updateIndexes(state) {
      db.exec("DELETE FROM outcomes; DELETE FROM pair_stats; DELETE FROM lessons; DELETE FROM rules;");
      const addOutcome = db.prepare("INSERT OR IGNORE INTO outcomes VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
      const addPair = db.prepare(`INSERT INTO pair_stats VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(a,b,task_type) DO UPDATE SET wins = wins + excluded.wins, losses = losses + excluded.losses`);
      const addLesson = db.prepare("INSERT OR REPLACE INTO lessons VALUES (?, ?, ?, ?, ?, ?, ?)");
      const addRule = db.prepare("INSERT OR REPLACE INTO rules VALUES (?, ?, ?)");
      for (const outcome of state.outcomes) {
        const members = [...new Set(outcome.members)].sort();
        for (const type of outcome.taskTypes) {
          for (const [index, member] of members.entries()) {
            addOutcome.run(outcome.id, outcome.at, type, member, Number(outcome.win),
              outcome.revenue, outcome.expected ?? null, outcome.actual ?? null);
            for (const other of members.slice(index + 1)) {
              addPair.run(member, other, type, Number(outcome.win), Number(!outcome.win));
            }
          }
        }
      }
      for (const lesson of state.lessons) {
        addLesson.run(lesson.id, lesson.from ?? null, lesson.taskType ?? null, lesson.kind,
          lesson.delta ?? null, JSON.stringify(lesson.whenTerms || []), lesson.at ?? null);
      }
      for (const rule of [...state.pendingRules, ...state.acceptedRules]) {
        addRule.run(rule.id, rule.status, JSON.stringify(rule));
      }
    },
    close: () => db.close(),
  };
}
