import { loadCatalog } from "../../catalog.mjs";
import { desk, handle, learningState } from "../../engine/desk.mjs";
import { checkMembers, scaffoldMember } from "../../engine/members.mjs";
import { buildReport } from "../../engine/report.mjs";
import { rebuildLearning, learningOperation } from "../../engine/store.mjs";
import { rebuildSemantic } from "../../engine/semantic.mjs";
import { array, boolean, number, object, register, string } from "../registry.mjs";

const taskInput = object({ task: string }, ["task"]);
const text = { type: "string" };
const scalar = { anyOf: [text, number] };

for (const [name, description] of [
  ["route", "Choose members for a task."],
  ["brief", "Build a brief for a task."],
  ["prompt", "Build a prompt for another agent."],
]) {
  register({
    name, description, input: taskInput, output: { type: "object" },
    handler: ({ task }, context) => {
      const result = desk(task, undefined, context.paths, context.catalog);
      return result.decision.ok ? result : { ok: false, error: result.decision.error };
    },
  });
}

register({
  name: "feedback", description: "Record an observed outcome.", sideEffects: "write",
  input: object({
    task: string, win: boolean, revenue: number, note: text, expected: scalar,
    actual: scalar, skills: array(string), lead: string, persist: boolean,
  }, ["task", "win"]),
  output: { type: "object" },
  handler: (args, context) => handle({ ...args, at: context.clock().toISOString(), mode: "feedback", paths: context.paths }, context.catalog),
});
register({
  name: "insight", description: "Record a lesson about a member.", sideEffects: "write",
  input: object({ member: string, note: string, taskType: string }, ["member", "note"]),
  output: { type: "object" },
  handler: (args, context) => handle({ ...args, at: context.clock().toISOString(), mode: "insight", paths: context.paths }, context.catalog),
});
register({
  name: "report", description: "Summarize the desk's record.", output: string,
  handler: (_, { catalog, paths }) => {
    const state = learningState(paths, catalog);
    return buildReport(catalog, state, state.acceptedRules);
  },
});
register({
  name: "rules.list", description: "List pending rules.", output: array({ type: "object" }),
  handler: (_, { catalog, paths }) => learningState(paths, catalog).pendingRules || [],
});
for (const action of ["accept", "dismiss"]) {
  register({
    name: `rules.${action}`, description: `${action} a pending rule.`, sideEffects: "write",
    input: object({ id: string }, ["id"]), output: { type: "object" },
    handler: ({ id }, context) => {
      const result = handle({ mode: "rule", action, id, paths: context.paths }, context.catalog);
      if (result.ok && action === "accept" && result.rule.edit) context.reloadCatalog(loadCatalog(context.root));
      return result;
    },
  });
}
register({
  name: "rules.auto", description: "Accept repeated-outcome edits above a confidence threshold.", sideEffects: "write",
  input: object({ threshold: number }), output: { type: "object" },
  handler: ({ threshold = 0.8 }, context) => {
    if (threshold < 0.75 || threshold > 1) throw new Error("The threshold must be between 0.75 and 1.");
    const pending = learningState(context.paths, context.catalog).pendingRules
      .filter((rule) => rule.edit && rule.confidence >= threshold);
    let catalog = context.catalog;
    const accepted = [];
    for (const rule of pending) {
      const result = handle({ mode: "rule", action: "accept", id: rule.id, paths: context.paths }, catalog);
      if (!result.ok) throw new Error(result.error);
      accepted.push(result.rule);
      catalog = loadCatalog(context.root);
      context.reloadCatalog(catalog);
    }
    return { accepted };
  },
});
register({
  name: "member.new", description: "Scaffold a member.", sideEffects: "write",
  input: object({ id: string, name: text, role: text }, ["id"]), output: { type: "object" },
  handler(args, { root, reloadCatalog }) {
    const dir = scaffoldMember(root, args);
    reloadCatalog(loadCatalog(root));
    return { dir, id: args.id };
  },
});
register({
  name: "member.check", description: "Check the catalog and refresh the local index.", sideEffects: "write", output: { type: "object" },
  handler: (_, { catalog, paths }) => {
    const errors = checkMembers(catalog);
    if (!errors.length) learningOperation(paths, (store) => store.transaction(() => rebuildSemantic(catalog, store)));
    return { errors, memberCount: catalog.skills.length, playbookCount: catalog.playbooks.length };
  },
});
register({
  name: "member.list", description: "List members.", output: array({ type: "object" }),
  handler: (_, { catalog }) => catalog.skills,
});
register({
  name: "playbook.list", description: "List playbooks.", output: array({ type: "object" }),
  handler: (_, { catalog }) => catalog.playbooks,
});
register({
  name: "learn.rebuild", description: "Replay learning events.", sideEffects: "write",
  output: { type: "object" },
  handler: (_, { catalog, paths }) => ({
    ...rebuildLearning(catalog, paths), path: paths.state,
  }),
});
