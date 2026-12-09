import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { catalog } from "../catalog.mjs";
import { sqliteAvailable } from "../engine/storage.mjs";
import { dataPaths, learningOperation, loadLearning } from "../engine/store.mjs";

if (!sqliteAvailable) throw new Error("This SQLite benchmark requires Node with node:sqlite enabled.");
const root = mkdtempSync(join(tmpdir(), "dream-team-benchmark-"));
const paths = dataPaths(root, { adapter: "sqlite", publicEvents: join(root, "empty-public.jsonl") });
try {
  learningOperation(paths, (store) => store.transaction(() => {
    for (let index = 0; index < 10000; index++) {
      store.appendEvent({
        id: `synthetic-${index}`, kind: "outcome", at: "2026-01-01T00:00:00.000Z",
        task: "Synthetic content test", taskTypes: ["short-form"], members: ["garyvee"],
        lead: "garyvee", teacher: "garyvee", win: true, note: "",
      });
    }
  }));
  const samples = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    const start = performance.now();
    const state = loadLearning(catalog, paths);
    const ms = performance.now() - start;
    if (state.outcomes.length !== 10000) throw new Error("Synthetic outcomes were not fully replayed.");
    samples.push(Math.round(ms));
  }
  console.log(`Synthetic SQLite replay: 10,000 outcomes; first ${samples[0]} ms, cached ${samples[1]} ms and ${samples[2]} ms.`);
  console.log("Times exclude process startup and data generation; results vary by machine and history.");
} finally {
  rmSync(root, { recursive: true, force: true });
}
