import { listTrends, scanTrends } from "../../engine/trends.mjs";
import { number, object, register } from "../registry.mjs";

register({
  name: "trends.scan", description: "Fetch recent public signals into the private trend index.", sideEffects: "write",
  output: { type: "object" }, handler: (_, context) => scanTrends(context),
});
register({
  name: "trends.list", description: "List collected signals and their source freshness.",
  input: object({ query: { type: "string" }, source: { type: "string" }, newSince: { type: "string" }, limit: number }),
  output: { type: "object" }, handler: listTrends,
});
