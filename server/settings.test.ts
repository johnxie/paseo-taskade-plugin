import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getSelection, getToken, pluginDataDir, removeToken, saveSelection, saveToken } from "./settings";

let home: string;
const previousHome = process.env.PASEO_HOME;
const previousKey = process.env.TASKADE_API_KEY;

beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), "paseo-taskade-"));
  process.env.PASEO_HOME = home;
  delete process.env.TASKADE_API_KEY;
});

afterEach(async () => {
  if (previousHome === undefined) delete process.env.PASEO_HOME;
  else process.env.PASEO_HOME = previousHome;
  if (previousKey === undefined) delete process.env.TASKADE_API_KEY;
  else process.env.TASKADE_API_KEY = previousKey;
  await rm(home, { recursive: true, force: true });
});

describe("token storage", () => {
  it("reports no token when nothing is saved", async () => {
    await expect(getToken()).resolves.toEqual({ token: "", source: "none" });
  });

  it("falls back to TASKADE_API_KEY", async () => {
    process.env.TASKADE_API_KEY = " env-token ";
    await expect(getToken()).resolves.toEqual({ token: "env-token", source: "environment" });
  });

  it("prefers a saved token and writes it readable only by the user", async () => {
    process.env.TASKADE_API_KEY = "env-token";
    await saveToken("saved-token");

    await expect(getToken()).resolves.toEqual({ token: "saved-token", source: "saved" });
    const file = join(pluginDataDir(), "settings.json");
    expect(pluginDataDir()).toBe(join(home, "plugin-data", "taskade"));
    if (process.platform !== "win32") {
      expect((await stat(file)).mode & 0o777).toBe(0o600);
    }
  });

  it("removes the token and keeps the selection", async () => {
    await saveToken("saved-token");
    await saveSelection({ workspaceId: "w1", projectId: "p1", projectName: "Roadmap" });
    await removeToken();

    await expect(getToken()).resolves.toEqual({ token: "", source: "none" });
    await expect(getSelection()).resolves.toMatchObject({ projectId: "p1" });
    expect(JSON.parse(await readFile(join(pluginDataDir(), "settings.json"), "utf8"))).not.toHaveProperty("token");
  });
});

describe("selection", () => {
  it("has defaults and merges saves that run at the same time", async () => {
    await expect(getSelection()).resolves.toEqual({
      workspaceId: null,
      projectId: null,
      projectName: null,
      showCompleted: false,
    });

    await Promise.all([saveSelection({ workspaceId: "w1" }), saveSelection({ showCompleted: true })]);
    await expect(getSelection()).resolves.toEqual({
      workspaceId: "w1",
      projectId: null,
      projectName: null,
      showCompleted: true,
    });
  });
});
