export const TASKADE_API_URL = "https://www.taskade.com/api/v1";

export interface TaskadeClientOptions {
  token: string;
  baseUrl?: string;
  fetch?: typeof fetch;
}

export interface NamedItem {
  id: string;
  name: string;
}

export interface TaskadeTask {
  id: string;
  text?: string;
  parentId?: string | null;
  completed?: boolean;
}

export class TaskadeApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "TaskadeApiError";
  }
}

const PAGE_SIZE = 200;

async function errorMessage(response: Response): Promise<string> {
  if (response.status === 429) {
    const retryAfter = response.headers.get("retry-after");
    return `Taskade rate limit reached. Try again${retryAfter ? ` in ${retryAfter} seconds` : " in a minute"}.`;
  }
  try {
    const body = (await response.json()) as { message?: string };
    if (body?.message) return `Taskade API error (${response.status}): ${body.message}`;
  } catch {
    // The body was not JSON. Fall back to the status line.
  }
  return `Taskade API error (${response.status}): ${response.statusText || "request failed"}`;
}

/** A small client for the Taskade REST API v1, authenticated with a personal access token. */
export function createTaskadeClient({ token, baseUrl = TASKADE_API_URL, fetch: fetchImpl = fetch }: TaskadeClientOptions) {
  if (!token.trim()) {
    throw new TaskadeApiError("Taskade is not connected. Add a personal access token first.", 401);
  }

  async function request<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
    const response = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token.trim()}`,
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      throw new TaskadeApiError(await errorMessage(response), response.status);
    }
    return (await response.json()) as T;
  }

  const id = encodeURIComponent;

  return {
    async listWorkspaces(): Promise<NamedItem[]> {
      const data = await request<{ items?: Array<NamedItem | null> }>("GET", "/workspaces");
      return (data.items ?? [])
        .filter((item): item is NamedItem => item != null && Boolean(item.id))
        .map((item) => ({ id: item.id, name: item.name || item.id }));
    },

    /**
     * Lists the folders of every workspace, as "Workspace / Folder". The folder list of a workspace
     * includes its home folder, whose ID is the workspace ID.
     */
    async listFolders(): Promise<NamedItem[]> {
      const folders: NamedItem[] = [];
      for (const workspace of await this.listWorkspaces()) {
        const data = await request<{ items?: Array<NamedItem | null> }>("GET", `/workspaces/${id(workspace.id)}/folders`);
        const items = (data.items ?? []).filter((item): item is NamedItem => item != null && Boolean(item.id));
        if (items.length === 0) {
          folders.push(workspace);
          continue;
        }
        for (const folder of items) {
          folders.push({ id: folder.id, name: `${workspace.name} / ${folder.name || folder.id}` });
        }
      }
      return folders;
    },

    async listProjects(folderId: string): Promise<NamedItem[]> {
      const data = await request<{ items?: Array<{ id: string; name?: string } | null> }>(
        "GET",
        `/folders/${id(folderId)}/projects`,
      );
      return (data.items ?? [])
        .filter((item): item is { id: string; name?: string } => item != null && Boolean(item.id))
        .map((item) => ({ id: item.id, name: item.name || "Untitled project" }));
    },

    async getProjectName(projectId: string): Promise<string> {
      const data = await request<{ item?: { name?: string } }>("GET", `/projects/${id(projectId)}`);
      return data.item?.name || "Untitled project";
    },

    /** Reads the first page of tasks, in project order. */
    async listTasks(projectId: string): Promise<{ items: TaskadeTask[]; hasMore: boolean }> {
      const data = await request<{ items?: TaskadeTask[]; hasMore?: boolean }>(
        "GET",
        `/projects/${id(projectId)}/tasks?limit=${PAGE_SIZE}`,
      );
      return { items: data.items ?? [], hasMore: data.hasMore ?? false };
    },

    /** Adds one task at the end of the project. */
    async createTask(projectId: string, content: string): Promise<string | null> {
      const data = await request<{ item?: Array<{ id: string }> }>("POST", `/projects/${id(projectId)}/tasks/`, {
        tasks: [{ content, contentType: "text/markdown", placement: "beforeend" }],
      });
      return data.item?.[0]?.id ?? null;
    },

    async completeTask(projectId: string, taskId: string): Promise<void> {
      await request("POST", `/projects/${id(projectId)}/tasks/${id(taskId)}/complete`);
    },
  };
}

export type TaskadeClient = ReturnType<typeof createTaskadeClient>;
