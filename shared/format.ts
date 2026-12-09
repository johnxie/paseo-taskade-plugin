export const TASKADE_APP_URL = "https://www.taskade.com";

export interface TaskadeTaskInput {
  id: string;
  text?: string;
  parentId?: string | null;
  completed?: boolean;
}

export interface TaskRow {
  id: string;
  text: string;
  parentId: string | null;
  completed: boolean;
  depth: number;
}

export function projectUrl(projectId: string): string {
  return `${TASKADE_APP_URL}/d/${encodeURIComponent(projectId)}`;
}

/**
 * Keeps the order of the API and adds a depth for indentation. A task whose parent is not in the
 * list (the parent is on another page) starts at depth 0.
 */
export function toTaskRows(tasks: readonly TaskadeTaskInput[]): TaskRow[] {
  const depthById = new Map<string, number>();
  return tasks.map((task) => {
    const parentId = task.parentId ?? null;
    const parentDepth = parentId == null ? undefined : depthById.get(parentId);
    const depth = parentDepth == null ? 0 : parentDepth + 1;
    depthById.set(task.id, depth);
    return { id: task.id, text: (task.text ?? "").trim(), parentId, completed: task.completed ?? false, depth };
  });
}

/** Hides completed tasks and every task below a completed task. */
export function openTaskRows(rows: readonly TaskRow[]): TaskRow[] {
  const hidden = new Set<string>();
  return rows.filter((row) => {
    if (row.completed || (row.parentId != null && hidden.has(row.parentId))) {
      hidden.add(row.id);
      return false;
    }
    return true;
  });
}

export function matchesQuery(row: TaskRow, query: string): boolean {
  const needle = query.trim().toLowerCase();
  return needle.length === 0 || row.text.toLowerCase().includes(needle);
}

/** The text that goes into an agent prompt when the user attaches a task. */
export function taskAttachmentText(row: TaskRow, projectName: string, url: string, parentText?: string): string {
  const lines = [
    `Taskade task: ${row.text || "(empty task)"}`,
    `Project: ${projectName}`,
    `Status: ${row.completed ? "Completed" : "Open"}`,
  ];
  if (parentText) lines.push(`Parent task: ${parentText}`);
  lines.push(`Link: ${url}`);
  return lines.join("\n");
}

/**
 * The API returns the project title as the first task, with the other tasks below it. When the
 * first row is the only top-level row, drop it and move its subtasks up one level.
 */
export function withoutProjectTitle(rows: readonly TaskRow[]): TaskRow[] {
  const [first] = rows;
  if (first == null || first.depth !== 0 || rows.some((row, index) => index > 0 && row.depth === 0)) {
    return [...rows];
  }
  return rows.slice(1).map((row) => ({
    ...row,
    parentId: row.parentId === first.id ? null : row.parentId,
    depth: row.depth - 1,
  }));
}
