import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("daily publication rejects private homes in the checkout, including symlink aliases", (t) => {
  const repo = dirname(dirname(fileURLToPath(import.meta.url)));
  const probe = spawnSync("git", ["rev-parse", "--show-toplevel"], { cwd: repo });
  if (probe.status !== 0 || process.platform === "win32") return t.skip("requires a Git checkout and POSIX shell");
  const temp = mkdtempSync(join(tmpdir(), "desk-daily-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const alias = join(temp, "alias");
  symlinkSync(repo, alias);
  const homes = ["relative", join(repo, "private-do-not-create"),
    `${dirname(repo)}/${basename(repo)}/../${basename(repo)}/private-do-not-create`,
    join(alias, "private-do-not-create")];
  for (const home of homes) {
    const result = spawnSync("sh", ["scripts/daily-learning.sh"], {
      cwd: repo, env: { ...process.env, DREAM_TEAM_HOME: home }, encoding: "utf8", timeout: 5000,
    });
    assert.equal(result.status, 1, `${home}: ${result.stderr}`);
    assert.match(result.stderr, /absolute path|private directory outside/);
  }
  const defaultEnv = { ...process.env, HOME: repo };
  delete defaultEnv.DREAM_TEAM_HOME;
  const defaultHome = spawnSync("sh", ["scripts/daily-learning.sh"], {
    cwd: repo, env: defaultEnv, encoding: "utf8", timeout: 5000,
  });
  assert.equal(defaultHome.status, 1, defaultHome.stderr);
  assert.match(defaultHome.stderr, /private directory outside/);
});
