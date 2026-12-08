import { rebuildSemantic, semanticIndex, semanticMatches } from "../../engine/semantic.mjs";
import { learningOperation } from "../../engine/store.mjs";
import { array, number, object, register, string } from "../registry.mjs";

register({
  name: "embed.reindex", description: "Build or refresh the local semantic index.", sideEffects: "write",
  output: { type: "object" },
  handler: (_, { catalog, paths }) => learningOperation(paths, (store) =>
    store.transaction(() => rebuildSemantic(catalog, store))),
});
register({
  name: "search.semantic", description: "Search member and playbook material by similarity.",
  input: object({ task: string, limit: number }, ["task"]), output: array({ type: "object" }),
  handler: ({ task, limit = 5 }, { catalog, paths }) => learningOperation(paths, (store) => {
    const matches = semanticMatches(semanticIndex(catalog, { store }), task);
    return [...matches.member.values(), ...matches.playbook.values()]
      .sort((a, b) => b.score - a.score || a.ownerId.localeCompare(b.ownerId))
      .slice(0, Math.max(0, Math.floor(limit)));
  }),
});
