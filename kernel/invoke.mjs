import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { loadCatalog, catalog as defaultCatalog } from "../catalog.mjs";
import { blockedTask, REFUSAL } from "../engine/ethics.mjs";
import { dataPaths } from "../engine/store.mjs";
import { withStore } from "../engine/storage.mjs";
import { find, list, validate } from "./registry.mjs";
import "./functions/desk.mjs";
import "./functions/semantic.mjs";
import "./functions/artifacts.mjs";
import "./functions/trends.mjs";
import "./functions/revenue.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
let repoCatalog = defaultCatalog;

export { list };

export function invoke(name, args = {}, ctx = {}) {
  const entry = find(name);
  if (!entry) return { ok: false, code: "UNKNOWN_FUNCTION", message: `Unknown function: ${name}` };
  const began = performance.now();
  const paths = ctx.paths ?? dataPaths(ctx.home);
  const clock = ctx.clock ?? (() => new Date());
  const root = ctx.root ?? ROOT;
  let result;
  try {
    const error = validate(entry.input, args);
    const catalog = ctx.catalog ?? (ctx.root ? loadCatalog(root) : repoCatalog);
    const ethics = (task) => blockedTask(task, catalog);
    if (error) {
      result = { ok: false, code: "INVALID_INPUT", message: error };
    } else if (Object.hasOwn(entry.input.properties, "task") && ethics(args.task)) {
      result = { ok: false, code: "REFUSED", message: REFUSAL };
    } else {
      const data = entry.handler(args, {
        ...ctx, catalog, paths, root, clock, ethics,
        reloadCatalog(next) {
          if (!ctx.catalog && !ctx.root) repoCatalog = next;
        },
      });
      const error = validate(entry.output, data, "output");
      if (error) result = { ok: false, code: "INVALID_OUTPUT", message: error };
      else if (data?.ok === false) result = { ok: false, code: "OPERATION_FAILED", message: data.error };
      else result = { ok: true, data };
    }
  } catch (error) {
    result = { ok: false, code: "OPERATION_FAILED", message: error.message };
  }
  const event = {
    id: randomUUID(), kind: "invocation", at: clock().toISOString(),
    fn: name, ms: Math.round(performance.now() - began), ok: result.ok,
  };
  try {
    if (ctx.logger) ctx.logger(event);
    else withStore(paths, (store) => store.appendEvent(event));
  } catch {
    // Invocation telemetry cannot turn a completed write into a reported failure.
  }
  return result;
}
