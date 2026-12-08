import { createHash } from "node:crypto";

export function publicEventId(id) {
  return `public-${createHash("sha256").update(`dream-team:public:v1:${id}`).digest("hex")}`;
}

export function feedbackEvent(event) {
  return event.kind === "measurement" ? event.feedback : event;
}

export function publicLearning(catalog, events) {
  const members = new Set(catalog.skills.map(({ id }) => id));
  const types = new Set(["general", ...catalog.intents.map(({ id }) => id)]);
  const safeId = /^[a-z][a-z0-9-]{1,64}$/;
  const rows = [];
  const seen = new Set();
  for (const origin of events) {
    const event = feedbackEvent(origin);
    if (!event || !["outcome", "miss"].includes(event.kind) || !event.id) continue;
    const id = event.public && /^public-[a-f0-9]{64}$/.test(event.id) ? event.id : publicEventId(event.id);
    if (seen.has(id)) continue;
    const attributed = [...new Set(event.members || event.skills || [])].filter((id) => members.has(id) && safeId.test(id));
    const taskTypes = [...new Set(event.taskTypes || event.intents || [])].filter((id) => types.has(id) && safeId.test(id));
    if (!attributed.length || !taskTypes.length) continue;
    const win = event.kind === "outcome" && event.win === true;
    const month = /^\d{4}-(?:0[1-9]|1[0-2])/.exec(event.at)?.[0];
    rows.push({
      id, kind: win ? "outcome" : "miss", public: true, win, members: attributed, taskTypes,
      ...(month ? { at: `${month}-01T00:00:00.000Z` } : {}),
    });
    seen.add(id);
  }
  return rows;
}
