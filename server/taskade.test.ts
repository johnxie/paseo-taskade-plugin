import { describe, expect, it, vi } from "vitest";
import { createTaskadeClient, TaskadeApiError } from "./taskade";

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
}

function fakeFetch(...responses: Response[]) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetch = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const next = responses.shift();
    if (!next) throw new Error("unexpected request");
    return next;
  });
  return { fetch: fetch as unknown as typeof globalThis.fetch, calls };
}

const baseUrl = "https://api.test/v1";

describe("createTaskadeClient", () => {
  it("refuses an empty token", () => {
    expect(() => createTaskadeClient({ token: "  " })).toThrow(TaskadeApiError);
  });

  it("lists workspaces with a bearer token and drops null items", async () => {
    const { fetch, calls } = fakeFetch(jsonResponse(200, { ok: true, items: [{ id: "w1", name: "Team" }, null] }));
    const client = createTaskadeClient({ token: " fixture-token ", baseUrl, fetch });

    await expect(client.listWorkspaces()).resolves.toEqual([{ id: "w1", name: "Team" }]);
    expect(calls[0].url).toBe("https://api.test/v1/workspaces");
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe("Bearer fixture-token");
  });

  it("lists the folders of every workspace, home folder included", async () => {
    const { fetch, calls } = fakeFetch(
      jsonResponse(200, { ok: true, items: [{ id: "w1", name: "Team" }, { id: "w2", name: "Solo" }] }),
      jsonResponse(200, { ok: true, items: [{ id: "w1", name: "Home" }, { id: "f1", name: "Marketing" }] }),
      jsonResponse(200, { ok: true, items: [] }),
    );
    const client = createTaskadeClient({ token: "t", baseUrl, fetch });

    await expect(client.listFolders()).resolves.toEqual([
      { id: "w1", name: "Team / Home" },
      { id: "f1", name: "Team / Marketing" },
      { id: "w2", name: "Solo" },
    ]);
    expect(calls.map((call) => call.url)).toEqual([
      "https://api.test/v1/workspaces",
      "https://api.test/v1/workspaces/w1/folders",
      "https://api.test/v1/workspaces/w2/folders",
    ]);
  });

  it("lists the projects of a folder and names untitled ones", async () => {
    const { fetch, calls } = fakeFetch(jsonResponse(200, { ok: true, items: [{ id: "p1", name: "Roadmap" }, { id: "p2" }] }));
    const client = createTaskadeClient({ token: "t", baseUrl, fetch });

    await expect(client.listProjects("w 1")).resolves.toEqual([
      { id: "p1", name: "Roadmap" },
      { id: "p2", name: "Untitled project" },
    ]);
    expect(calls[0].url).toBe("https://api.test/v1/folders/w%201/projects");
  });

  it("reads tasks and whether more exist", async () => {
    const { fetch, calls } = fakeFetch(
      jsonResponse(200, { ok: true, items: [{ id: "t1", text: "One" }], hasMore: true, nextCursor: "t1" }),
    );
    const client = createTaskadeClient({ token: "t", baseUrl, fetch });

    await expect(client.listTasks("p1")).resolves.toEqual({ items: [{ id: "t1", text: "One" }], hasMore: true });
    expect(calls[0].url).toBe("https://api.test/v1/projects/p1/tasks?limit=200");
  });

  it("adds a task at the end of the project", async () => {
    const { fetch, calls } = fakeFetch(jsonResponse(200, { ok: true, item: [{ id: "new-1", text: "Ship it" }] }));
    const client = createTaskadeClient({ token: "t", baseUrl, fetch });

    await expect(client.createTask("p1", "Ship it")).resolves.toBe("new-1");
    expect(calls[0].init.method).toBe("POST");
    expect(calls[0].url).toBe("https://api.test/v1/projects/p1/tasks/");
    expect(JSON.parse(String(calls[0].init.body))).toEqual({
      tasks: [{ content: "Ship it", contentType: "text/markdown", placement: "beforeend" }],
    });
  });

  it("completes a task", async () => {
    const { fetch, calls } = fakeFetch(jsonResponse(200, { ok: true, item: { id: "t1", completed: true } }));
    const client = createTaskadeClient({ token: "t", baseUrl, fetch });

    await client.completeTask("p1", "t1");
    expect(calls[0].init.method).toBe("POST");
    expect(calls[0].url).toBe("https://api.test/v1/projects/p1/tasks/t1/complete");
  });

  it("reports the API message on an error", async () => {
    const { fetch } = fakeFetch(
      jsonResponse(401, { ok: false, code: "UNAUTHORIZED", message: "Invalid token", statusMessage: "Unauthorized" }),
    );
    const client = createTaskadeClient({ token: "bad", baseUrl, fetch });

    await expect(client.listWorkspaces()).rejects.toMatchObject({
      name: "TaskadeApiError",
      status: 401,
      message: "Taskade API error (401): Invalid token",
    });
  });

  it("explains a rate limit with the wait time", async () => {
    const { fetch } = fakeFetch(jsonResponse(429, { ok: false, message: "Too Many Requests" }, { "Retry-After": "12" }));
    const client = createTaskadeClient({ token: "t", baseUrl, fetch });

    await expect(client.listWorkspaces()).rejects.toThrow("Taskade rate limit reached. Try again in 12 seconds.");
  });
});
