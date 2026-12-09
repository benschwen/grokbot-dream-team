import { measureArtifact, trackArtifact } from "../../engine/artifacts.mjs";
import { publicLearning } from "../../engine/public-learning.mjs";
import { readLearningEvents } from "../../engine/store.mjs";
import { array, boolean, number, object, register, string } from "../registry.mjs";

register({
  name: "track", description: "Record a published artifact and its expected metric.", sideEffects: "write",
  input: object({
    kind: { ...string, enum: ["post", "video", "email", "dm", "idea"] },
    platform: string, task: string, expect: string, lossRatio: number, members: array(string),
    direction: { ...string, enum: ["higher", "lower"] }, evaluateAt: string,
  }, ["kind", "platform", "task", "expect"]),
  output: { type: "object" }, handler: trackArtifact,
});
register({
  name: "measure", description: "Record an artifact's measured result.", sideEffects: "write",
  input: object({ id: string, actual: string, note: string }, ["id", "actual"]),
  output: { type: "object" }, handler: measureArtifact,
});
register({
  name: "export.public", description: "Export anonymized outcome events as JSONL.",
  input: object({ public: { ...boolean, enum: [true] } }),
  output: { type: "object" },
  handler: (_, { catalog, paths }) => {
    const rows = publicLearning(catalog, readLearningEvents(paths));
    return { events: rows.length, jsonl: rows.map((row) => JSON.stringify(row) + "\n").join("") };
  },
});
