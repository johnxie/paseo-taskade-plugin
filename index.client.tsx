import type { PluginClientContext, PluginSidebarItemProps } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { SettingsScreen } from "./client/SettingsScreen";
import { TasksScreen } from "./client/TasksScreen";
import { taskAttachments } from "./shared/taskade";

const ICON = "ListChecks";
const SCREEN_ID = "tasks";

function TaskadeSidebarItem({ currentScreen, openScreen }: PluginSidebarItemProps) {
  return (
    <SidebarRow
      icon={ICON}
      active={currentScreen?.screenId === SCREEN_ID}
      onPress={() => openScreen({ screenId: SCREEN_ID })}
    />
  );
}

export default function contribute(client: PluginClientContext) {
  const cleanups = [
    client.addScreen({ id: SCREEN_ID, title: "Taskade", Component: TasksScreen }),
    client.addSidebarHeaderItem({ id: SCREEN_ID, title: "Taskade", Component: TaskadeSidebarItem }),
    client.addCommandCenterItem({
      id: "taskade-tasks",
      title: "Taskade: Tasks",
      icon: ICON,
      keywords: ["taskade", "tasks", "todo"],
      context: "global",
      onSelect({ openScreen }) {
        openScreen({ screenId: SCREEN_ID });
      },
    }),
    client.addSettingsScreen({ id: "taskade", title: "Taskade", icon: ICON, Component: SettingsScreen }),
    client.addAttachmentSource(taskAttachments),
  ];
  return () => cleanups.forEach((cleanup) => cleanup());
}
