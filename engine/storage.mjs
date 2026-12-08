import { filesStore } from "./storage-files.mjs";
import { sqliteStore } from "./storage-sqlite.mjs";

const sqlite = process.env.DREAM_TEAM_STORE === "files" ? undefined : await import("node:sqlite").catch((error) => {
  if (error.code !== "ERR_UNKNOWN_BUILTIN_MODULE") throw error;
});

export const sqliteAvailable = Boolean(sqlite);

export function withStore(paths, operation) {
  const adapter = paths.adapter || process.env.DREAM_TEAM_STORE || (sqliteAvailable ? "sqlite" : "files");
  if (adapter !== "sqlite" && adapter !== "files") throw new Error("DREAM_TEAM_STORE must be sqlite or files.");
  if (adapter === "sqlite" && !sqliteAvailable) throw new Error("The sqlite adapter requires Node with node:sqlite.");
  const store = adapter === "sqlite" ? sqliteStore(paths, sqlite.DatabaseSync) : filesStore(paths);
  try {
    return operation(store);
  } finally {
    store.close();
  }
}
