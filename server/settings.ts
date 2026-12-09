import { promises as fs } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Selection } from "../shared/settings";

interface StoredSettings extends Partial<Selection> {
  token?: string;
}

/** PASEO_HOME is the daemon's own override for its home directory. */
export function pluginDataDir(): string {
  const paseoHome = process.env.PASEO_HOME ?? join(homedir(), ".paseo");
  return join(paseoHome, "plugin-data", "taskade");
}

function settingsFilePath(): string {
  return join(pluginDataDir(), "settings.json");
}

/** Only a missing file reads as empty. Any other read error propagates, so a save never drops data. */
async function readSettings(): Promise<StoredSettings> {
  try {
    return JSON.parse(await fs.readFile(settingsFilePath(), "utf8")) as StoredSettings;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

let writeQueue: Promise<unknown> = Promise.resolve();

/** Read, change and write under one queue, so two saves cannot overwrite each other. */
function mutateSettings(update: (current: StoredSettings) => StoredSettings): Promise<void> {
  const run = writeQueue.then(async () => {
    const next = update(await readSettings());
    await fs.mkdir(pluginDataDir(), { recursive: true, mode: 0o700 });
    await fs.writeFile(settingsFilePath(), JSON.stringify(next), { mode: 0o600 });
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

export async function saveToken(token: string): Promise<void> {
  await mutateSettings((current) => ({ ...current, token }));
}

export async function removeToken(): Promise<void> {
  await mutateSettings(({ token: _removed, ...rest }) => rest);
}

/** A token saved in the app wins over `TASKADE_API_KEY` in the daemon environment. */
export async function getToken(): Promise<{ token: string; source: "saved" | "environment" | "none" }> {
  const saved = (await readSettings()).token?.trim();
  if (saved) return { token: saved, source: "saved" };
  const fromEnvironment = process.env.TASKADE_API_KEY?.trim();
  if (fromEnvironment) return { token: fromEnvironment, source: "environment" };
  return { token: "", source: "none" };
}

export async function getSelection(): Promise<Selection> {
  const stored = await readSettings();
  return {
    workspaceId: stored.workspaceId ?? null,
    projectId: stored.projectId ?? null,
    projectName: stored.projectName ?? null,
    showCompleted: stored.showCompleted ?? false,
  };
}

export async function saveSelection(patch: Partial<Selection>): Promise<Selection> {
  await mutateSettings((current) => ({ ...current, ...patch }));
  return getSelection();
}
