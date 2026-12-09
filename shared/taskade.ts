import { defineAttachmentSource, defineRpc, PluginAttachmentSearchPayloadSchema } from "@getpaseo/plugin";
import { z } from "zod";

export const NamedItemSchema = z.object({ id: z.string(), name: z.string() });

export const TaskRowSchema = z.object({
  id: z.string(),
  text: z.string(),
  parentId: z.string().nullable(),
  completed: z.boolean(),
  depth: z.number(),
});

/** The folders of every workspace, home folders included, named "Workspace / Folder". */
export const listFoldersRpc = defineRpc({
  name: "taskade.folders",
  input: z.object({}),
  output: z.object({ items: z.array(NamedItemSchema) }),
});

export const listProjectsRpc = defineRpc({
  name: "taskade.projects",
  input: z.object({ folderId: z.string().min(1) }),
  output: z.object({ items: z.array(NamedItemSchema) }),
});

export const listTasksRpc = defineRpc({
  name: "taskade.tasks",
  input: z.object({ projectId: z.string().min(1), showCompleted: z.boolean().optional() }),
  output: z.object({ items: z.array(TaskRowSchema), hasMore: z.boolean(), url: z.string() }),
});

export const createTaskRpc = defineRpc({
  name: "taskade.create-task",
  input: z.object({ projectId: z.string().min(1), content: z.string().trim().min(1).max(2000) }),
  output: z.object({ id: z.string().nullable() }),
});

export const completeTaskRpc = defineRpc({
  name: "taskade.complete-task",
  input: z.object({ projectId: z.string().min(1), taskId: z.string().min(1) }),
  output: z.object({ ok: z.boolean() }),
});

export const searchTasksRpc = defineRpc({
  name: "tasks.search",
  input: z.object({ query: z.string() }),
  output: PluginAttachmentSearchPayloadSchema,
});

export const taskAttachments = defineAttachmentSource({
  id: "tasks",
  title: "Taskade task",
  icon: "ListChecks",
  pickerTitle: "Attach Taskade task",
  searchPlaceholder: "Search tasks in the selected project",
  search: searchTasksRpc,
});
