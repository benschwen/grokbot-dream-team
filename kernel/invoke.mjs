import { randomUUID } from "node:crypto";
import { mkdirSync, appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog, catalog as defaultCatalog } from "../catalog.mjs";
import { blockedTask, REFUSAL } from "../engine/ethics.mjs";
import { dataPaths } from "../engine/store.mjs";
import { find, list, validate } from "./registry.mjs";
import "./functions/desk.mjs";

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
    if (error) {
      result = { ok: false, code: "INVALID_INPUT", message: error };
    } else if (Object.hasOwn(entry.input.properties, "task") && blockedTask(args.task)) {
      result = { ok: false, code: "REFUSED", message: REFUSAL };
    } else {
      const catalog = ctx.catalog ?? (ctx.root ? loadCatalog(root) : repoCatalog);
      const data = entry.handler(args, {
        ...ctx, catalog, paths, root, clock, ethics: blockedTask,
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
    else {
      const path = join(paths.root, "data", "invocations.jsonl");
      mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
      appendFileSync(path, `${JSON.stringify(event)}\n`, { mode: 0o600 });
    }
  } catch {
    // Invocation telemetry cannot turn a completed write into a reported failure.
  }
  return result;
}
