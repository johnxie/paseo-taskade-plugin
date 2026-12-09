import type { RpcInput, RpcOutput } from "@getpaseo/plugin";
import { matchesQuery, openTaskRows, projectUrl, taskAttachmentText, toTaskRows, withoutProjectTitle } from "../shared/format";
import type { saveSelectionRpc, saveTokenRpc } from "../shared/settings";
import type {
  completeTaskRpc,
  createTaskRpc,
  listProjectsRpc,
  listTasksRpc,
  searchTasksRpc,
} from "../shared/taskade";
import { createTaskadeClient } from "./taskade";
import { getSelection, getToken, removeToken, saveSelection, saveToken } from "./settings";

const MAX_ATTACHMENT_RESULTS = 25;

async function client() {
  return createTaskadeClient({ token: (await getToken()).token });
}

/** Checks the token with Taskade before it is saved, so a typo shows here and not as an empty list. */
export async function connect({ token }: RpcInput<typeof saveTokenRpc>) {
  await createTaskadeClient({ token }).listWorkspaces();
  await saveToken(token);
  return { ok: true };
}

export async function connection() {
  const { source } = await getToken();
  return { connected: source !== "none", source };
}

export async function disconnect() {
  await removeToken();
  return { ok: true };
}

export async function selection() {
  return getSelection();
}

export async function updateSelection(patch: RpcInput<typeof saveSelectionRpc>) {
  return saveSelection(patch);
}

export async function listWorkspaces() {
  return { items: await (await client()).listWorkspaces() };
}

export async function listProjects({ workspaceId }: RpcInput<typeof listProjectsRpc>) {
  return { items: await (await client()).listProjects(workspaceId) };
}

export async function listTasks({
  projectId,
  showCompleted,
}: RpcInput<typeof listTasksRpc>): Promise<RpcOutput<typeof listTasksRpc>> {
  const { items, hasMore } = await (await client()).listTasks(projectId);
  const rows = withoutProjectTitle(toTaskRows(items));
  return { items: showCompleted ? rows : openTaskRows(rows), hasMore, url: projectUrl(projectId) };
}

export async function createTask({ projectId, content }: RpcInput<typeof createTaskRpc>) {
  return { id: await (await client()).createTask(projectId, content) };
}

export async function completeTask({ projectId, taskId }: RpcInput<typeof completeTaskRpc>) {
  await (await client()).completeTask(projectId, taskId);
  return { ok: true };
}

/** Searches the open tasks of the project selected on the Taskade screen. */
export async function searchTasks({ query }: RpcInput<typeof searchTasksRpc>): Promise<RpcOutput<typeof searchTasksRpc>> {
  const { projectId, projectName } = await getSelection();
  if (!projectId) return { items: [] };

  const { items } = await (await client()).listTasks(projectId);
  const rows = openTaskRows(withoutProjectTitle(toTaskRows(items)));
  const textById = new Map(rows.map((row) => [row.id, row.text]));
  const url = projectUrl(projectId);
  const name = projectName ?? "Taskade project";

  return {
    items: rows
      .filter((row) => row.text.length > 0 && matchesQuery(row, query))
      .slice(0, MAX_ATTACHMENT_RESULTS)
      .map((row) => {
        const parentText = row.parentId ? textById.get(row.parentId) : undefined;
        return {
          id: row.id,
          identifier: name,
          title: row.text,
          subtitle: parentText ? `Under: ${parentText}` : undefined,
          url,
          text: taskAttachmentText(row, name, url, parentText),
          resourceType: "taskade-task",
        };
      }),
  };
}
