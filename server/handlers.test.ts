import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listTasks, searchTasks } from "./handlers";
import { saveSelection, saveToken } from "./settings";

let home: string;
const previousHome = process.env.PASEO_HOME;

const projectTasks = {
  ok: true,
  items: [
    { id: "a", text: "Launch plan", completed: false },
    { id: "b", text: "Write the launch post", parentId: "a", completed: false },
    { id: "c", text: "Old launch idea", completed: true },
    { id: "d", text: "Budget review", completed: false },
  ],
  hasMore: false,
  nextCursor: null,
};

beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), "paseo-taskade-"));
  process.env.PASEO_HOME = home;
  await saveToken("fixture-token");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(projectTasks), { status: 200 })),
  );
});

afterEach(async () => {
  vi.unstubAllGlobals();
  if (previousHome === undefined) delete process.env.PASEO_HOME;
  else process.env.PASEO_HOME = previousHome;
  await rm(home, { recursive: true, force: true });
});

describe("searchTasks", () => {
  it("returns nothing until a project is selected", async () => {
    await expect(searchTasks({ query: "" })).resolves.toEqual({ items: [] });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("matches open tasks of the selected project and builds the prompt text", async () => {
    await saveSelection({ projectId: "p1", projectName: "Roadmap" });
    const { items } = await searchTasks({ query: "launch" });

    expect(items.map((item) => item.id)).toEqual(["a", "b"]);
    expect(items[1]).toMatchObject({
      identifier: "Roadmap",
      title: "Write the launch post",
      subtitle: "Under: Launch plan",
      url: "https://www.taskade.com/d/p1",
      resourceType: "taskade-task",
    });
    expect(items[1].text).toContain("Parent task: Launch plan");
  });
});

describe("project title row", () => {
  it("is not listed and is not named as a parent", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              ok: true,
              items: [
                { id: "title", text: "Roadmap", completed: false },
                { id: "a", text: "Write the release notes", parentId: "title", completed: false },
              ],
              hasMore: false,
              nextCursor: null,
            }),
            { status: 200 },
          ),
      ),
    );
    await saveSelection({ projectId: "p1", projectName: "Roadmap" });

    expect((await listTasks({ projectId: "p1" })).items).toEqual([
      { id: "a", text: "Write the release notes", parentId: null, completed: false, depth: 0 },
    ]);
    const { items } = await searchTasks({ query: "release" });
    expect(items[0].subtitle).toBeUndefined();
    expect(items[0].text).not.toContain("Parent task");
  });
});

describe("listTasks", () => {
  it("hides completed tasks unless asked", async () => {
    expect((await listTasks({ projectId: "p1" })).items.map((row) => row.id)).toEqual(["a", "b", "d"]);
    expect((await listTasks({ projectId: "p1", showCompleted: true })).items.map((row) => row.id)).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
  });
});
