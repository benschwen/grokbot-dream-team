import { randomUUID } from "node:crypto";
import { applyFeedback } from "./learn.mjs";
import { routeTask } from "./router.mjs";
import { writeLearning } from "./store.mjs";

function metric(value) {
  const match = /^([a-z][a-z0-9_-]{0,39})=(\d+(?:\.\d+)?)$/i.exec(value.trim());
  if (!match || !Number.isFinite(Number(match[2]))) throw new Error("Use metric=value with a nonnegative number.");
  return { name: match[1].toLowerCase(), value: Number(match[2]) };
}

export function trackArtifact(args, { catalog, paths, clock }) {
  const expected = metric(args.expect);
  if (expected.value <= 0) throw new Error("The expected metric must be above zero.");
  const now = clock();
  let evaluateAt = null;
  if (args.evaluateAt !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(args.evaluateAt)) {
      throw new Error("evaluateAt must be an ISO timestamp with a timezone.");
    }
    const date = new Date(args.evaluateAt);
    if (!Number.isFinite(date.getTime())) throw new Error("evaluateAt must be a valid timestamp.");
    if (date <= now) throw new Error("evaluateAt must be in the future.");
    evaluateAt = date.toISOString();
  }
  const lossRatio = args.lossRatio ?? catalog.routing?.lossRatio ?? 0.5;
  if (!(lossRatio > 0 && lossRatio <= 1)) throw new Error("lossRatio must be above zero and at most one.");
  if (args.members?.some((id) => !catalog.skills.some((member) => member.id === id))) {
    throw new Error("Every attributed member must be in the catalog.");
  }
  return writeLearning(catalog, paths, (store, { state }) => {
    const decision = routeTask(catalog, args.task, state);
    if (!decision.ok) throw new Error(decision.blockReason || decision.error);
    const members = args.members?.length ? [...new Set(args.members)] : decision.ordered;
    const taskTypes = decision.playbook?.taskTypes || (decision.intents.length ? decision.intents : ["general"]);
    const artifact = {
      id: randomUUID(), kind: args.kind, platform: args.platform, task: args.task,
      playbook: decision.playbook?.id ?? null, taskTypes, members,
      lead: members.includes(decision.primary) ? decision.primary : members[0],
      expectedMetric: expected.name, expectedValue: expected.value, lossRatio,
      direction: args.direction || "higher", evaluateAt,
      actualValue: null, measuredAt: null, status: "pending",
    };
    store.appendEvent({ id: artifact.id, kind: "artifact", at: now.toISOString(), taskTypes, artifact });
    return { artifact };
  });
}

export function measureArtifact(args, { catalog, paths, clock }) {
  const actual = metric(args.actual);
  return writeLearning(catalog, paths, (store, { state, events, saveState }) => {
    const tracked = events.find(({ kind, id }) => kind === "artifact" && id === args.id);
    if (!tracked) throw new Error("No tracked artifact with that id.");
    const lastMeasurement = events.findLast((event) => event.kind === "measurement" && event.artifact.id === args.id);
    const previous = lastMeasurement?.artifact || tracked.artifact;
    if (actual.name !== previous.expectedMetric) throw new Error(`Expected metric ${previous.expectedMetric}.`);
    if (previous.measuredAt && actual.value === previous.actualValue) {
      return { artifact: previous, feedback: lastMeasurement.feedback ?? null, repeated: true };
    }
    if (previous.status !== "pending") throw new Error("The artifact already has a final result.");
    const now = clock();
    if (previous.evaluateAt && now < new Date(previous.evaluateAt)) {
      throw new Error(`Measurement is scheduled for ${previous.evaluateAt}.`);
    }
    const lowerIsBetter = previous.direction === "lower";
    const win = lowerIsBetter ? actual.value <= previous.expectedValue : actual.value >= previous.expectedValue;
    const loss = lowerIsBetter ? actual.value > previous.expectedValue / previous.lossRatio
      : actual.value < previous.expectedValue * previous.lossRatio;
    const at = now.toISOString();
    const artifact = { ...previous, actualValue: actual.value, measuredAt: at, status: win ? "win" : loss ? "loss" : "pending" };
    const result = win || loss ? applyFeedback(catalog, state, {
      id: `artifact-${artifact.id}`, at, task: artifact.task, taskTypes: artifact.taskTypes,
      skills: artifact.members, lead: artifact.lead, explicitLead: true, win, tracked: true,
      expected: `${artifact.expectedMetric}=${artifact.expectedValue}`, actual: args.actual,
      note: args.note || (win ? "The measured result reached the target." : "The measured result missed the loss threshold."),
    }) : null;
    const feedback = result?.event ?? null;
    store.appendEvent({ id: randomUUID(), kind: "measurement", at, taskTypes: artifact.taskTypes, artifact, feedback });
    if (result) saveState(result.state);
    return { artifact, feedback, repeated: false };
  });
}
