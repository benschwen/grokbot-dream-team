import { catalog } from "../catalog.mjs";
import { scanDiary } from "../engine/diary.mjs";

const [arg, ...extra] = process.argv.slice(2);
const since = arg === "--archive" ? "" : arg ?? new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
if (extra.length || (arg !== "--archive" && (!/^\d{4}-\d\d-\d\d$/.test(since)
    || !Number.isFinite(Date.parse(since)) || new Date(since).toISOString().slice(0, 10) !== since))) {
  console.error("Usage: npm run research:diary -- [YYYY-MM-DD | --archive]");
  process.exitCode = 2;
} else {
  for (const result of await scanDiary(catalog.skills, since)) {
    if (result.error) {
      console.error(result.source, result.error);
      process.exitCode = 1;
      continue;
    }
    console.error(result.source, result.rows.length, "items for review");
    for (const row of result.rows) console.log(JSON.stringify(row));
  }
}
