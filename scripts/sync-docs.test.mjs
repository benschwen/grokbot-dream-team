import test from "node:test";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("README, demo and offline prompt match the catalog and diagnostic roster", () => {
  execFileSync(process.execPath, [fileURLToPath(new URL("./sync-docs.mjs", import.meta.url)), "--check"]);
});
