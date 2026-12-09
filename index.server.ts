import type { PluginServerContext } from "@getpaseo/plugin/server";
import {
  completeTask,
  connect,
  connection,
  createTask,
  disconnect,
  listProjects,
  listTasks,
  listFolders,
  searchTasks,
  selection,
  updateSelection,
} from "./server/handlers";
import { connectionRpc, disconnectRpc, getSelectionRpc, saveSelectionRpc, saveTokenRpc } from "./shared/settings";
import {
  completeTaskRpc,
  createTaskRpc,
  listProjectsRpc,
  listTasksRpc,
  listFoldersRpc,
  searchTasksRpc,
} from "./shared/taskade";

export default function contribute(server: PluginServerContext) {
  server.handle(saveTokenRpc, connect);
  server.handle(connectionRpc, connection);
  server.handle(disconnectRpc, disconnect);
  server.handle(getSelectionRpc, selection);
  server.handle(saveSelectionRpc, updateSelection);
  server.handle(listFoldersRpc, listFolders);
  server.handle(listProjectsRpc, listProjects);
  server.handle(listTasksRpc, listTasks);
  server.handle(createTaskRpc, createTask);
  server.handle(completeTaskRpc, completeTask);
  server.handle(searchTasksRpc, searchTasks);
  return () => {};
}
