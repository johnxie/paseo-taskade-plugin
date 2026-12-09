import { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PluginScreenProps } from "@getpaseo/plugin/client";
import { useRpc } from "@getpaseo/plugin/client";
import type { PluginTheme } from "@getpaseo/plugin";
import {
  ExternalLink,
  Icon,
  Loading,
  ScrollView,
  SettingsAction,
  SettingsInput,
  type SettingsInputHandle,
  SettingsSection,
  SettingsSelect,
  SettingsSwitch,
} from "@getpaseo/plugin/client/ui";
import { connectionRpc, getSelectionRpc, saveSelectionRpc, type Selection } from "../shared/settings";
import { completeTaskRpc, createTaskRpc, listProjectsRpc, listTasksRpc, listWorkspacesRpc } from "../shared/taskade";
import type { TaskRow } from "../shared/format";
import { ConnectCard } from "./ConnectCard";

const KEY = "taskade";

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function TasksScreen({ theme }: PluginScreenProps) {
  const getConnection = useRpc(connectionRpc);
  const connection = useQuery({ queryKey: [KEY, "connection"], queryFn: () => getConnection({}) });

  if (connection.isLoading) return <Loading />;
  if (connection.error) {
    return <Message theme={theme} text={errorText(connection.error)} />;
  }
  if (!connection.data?.connected) {
    return <ConnectCard theme={theme} onSaved={() => void connection.refetch()} />;
  }
  return <TaskBrowser theme={theme} />;
}

function Message({ theme, text }: { theme: PluginTheme; text: string }) {
  return <Text style={{ color: theme.colors.foregroundMuted, padding: 24 }}>{text}</Text>;
}

function TaskBrowser({ theme }: { theme: PluginTheme }) {
  const queryClient = useQueryClient();
  const getSelection = useRpc(getSelectionRpc);
  const saveSelection = useRpc(saveSelectionRpc);
  const listWorkspaces = useRpc(listWorkspacesRpc);
  const listProjects = useRpc(listProjectsRpc);
  const listTasks = useRpc(listTasksRpc);
  const createTask = useRpc(createTaskRpc);
  const completeTask = useRpc(completeTaskRpc);

  const selection = useQuery({ queryKey: [KEY, "selection"], queryFn: () => getSelection({}) });
  const workspaceId = selection.data?.workspaceId ?? null;
  const projectId = selection.data?.projectId ?? null;
  const showCompleted = selection.data?.showCompleted ?? false;

  const workspaces = useQuery({ queryKey: [KEY, "workspaces"], queryFn: () => listWorkspaces({}) });
  const projects = useQuery({
    queryKey: [KEY, "projects", workspaceId],
    queryFn: () => listProjects({ workspaceId: workspaceId as string }),
    enabled: workspaceId != null,
  });
  const tasks = useQuery({
    queryKey: [KEY, "tasks", projectId, showCompleted],
    queryFn: () => listTasks({ projectId: projectId as string, showCompleted }),
    enabled: projectId != null,
  });

  const updateSelection = useMutation({
    mutationFn: (patch: Partial<Selection>) => saveSelection(patch),
    onSuccess: (next) => queryClient.setQueryData([KEY, "selection"], next),
  });

  const refreshTasks = useCallback(
    () => queryClient.invalidateQueries({ queryKey: [KEY, "tasks", projectId] }),
    [queryClient, projectId],
  );

  const complete = useMutation({
    mutationFn: (taskId: string) => completeTask({ projectId: projectId as string, taskId }),
    onSuccess: refreshTasks,
  });

  const inputRef = useRef<SettingsInputHandle>(null);
  const [draft, setDraft] = useState("");
  const add = useMutation({
    mutationFn: (content: string) => createTask({ projectId: projectId as string, content }),
    onSuccess: () => {
      inputRef.current?.replaceText("");
      setDraft("");
      return refreshTasks();
    },
  });

  const workspaceOptions = useMemo(
    () => [
      { label: "Choose a workspace", value: "" },
      ...(workspaces.data?.items ?? []).map((item) => ({ label: item.name, value: item.id })),
    ],
    [workspaces.data],
  );
  const projectOptions = useMemo(
    () => [
      { label: "Choose a project", value: "" },
      ...(projects.data?.items ?? []).map((item) => ({ label: item.name, value: item.id })),
    ],
    [projects.data],
  );

  if (selection.isLoading) return <Loading />;

  const { colors } = theme;
  const mutationError = updateSelection.error ?? complete.error ?? add.error;

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 16, maxWidth: 720, width: "100%", alignSelf: "center" }}>
      <SettingsSection title="Project">
        <SettingsSelect
          label="Workspace"
          value={workspaceId ?? ""}
          options={workspaceOptions}
          error={workspaces.error ? errorText(workspaces.error) : null}
          disabled={workspaces.isLoading}
          onValueChange={(value) =>
            updateSelection.mutate({ workspaceId: value || null, projectId: null, projectName: null })
          }
        />
        <SettingsSelect
          label="Project"
          value={projectId ?? ""}
          options={projectOptions}
          error={projects.error ? errorText(projects.error) : null}
          disabled={workspaceId == null || projects.isLoading}
          onValueChange={(value) => {
            const project = projects.data?.items.find((item) => item.id === value);
            updateSelection.mutate({ projectId: value || null, projectName: project?.name ?? null });
          }}
        />
        <SettingsSwitch
          label="Show completed tasks"
          value={showCompleted}
          onValueChange={(value) => updateSelection.mutate({ showCompleted: value })}
        />
      </SettingsSection>

      {mutationError ? <Text style={{ color: colors.statusDanger }}>{errorText(mutationError)}</Text> : null}

      {projectId == null ? (
        <Text style={{ color: colors.foregroundMuted }}>Choose a project to see its tasks.</Text>
      ) : (
        <>
          <SettingsSection
            title={selection.data?.projectName ?? "Tasks"}
            trailing={
              tasks.data ? (
                <ExternalLink href={tasks.data.url}>
                  <Text style={{ color: colors.accent }}>Open in Taskade</Text>
                </ExternalLink>
              ) : null
            }
          >
            <SettingsInput
              ref={inputRef}
              label="New task"
              placeholder="Write a task"
              onChangeText={setDraft}
              disabled={add.isPending}
            />
            <SettingsAction
              label="Add to the end of the project"
              actionLabel={add.isPending ? "Adding..." : "Add task"}
              onPress={() => add.mutate(draft.trim())}
              disabled={add.isPending || draft.trim().length === 0}
            />
          </SettingsSection>
          <TaskList
            theme={theme}
            loading={tasks.isLoading}
            error={tasks.error}
            rows={tasks.data?.items ?? []}
            hasMore={tasks.data?.hasMore ?? false}
            completingId={complete.isPending ? complete.variables : undefined}
            onComplete={(taskId) => complete.mutate(taskId)}
            onRefresh={() => void refreshTasks()}
          />
        </>
      )}
    </ScrollView>
  );
}

interface TaskListProps {
  theme: PluginTheme;
  loading: boolean;
  error: unknown;
  rows: readonly TaskRow[];
  hasMore: boolean;
  completingId: string | undefined;
  onComplete(taskId: string): void;
  onRefresh(): void;
}

function TaskList({ theme, loading, error, rows, hasMore, completingId, onComplete, onRefresh }: TaskListProps) {
  const { colors } = theme;
  if (loading) return <Loading />;
  if (error) return <Text style={{ color: colors.statusDanger }}>{errorText(error)}</Text>;

  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <Text style={{ color: colors.foregroundMuted, fontSize: 12 }}>
          {rows.length === 0 ? "No open tasks." : `${rows.length} ${rows.length === 1 ? "task" : "tasks"}`}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Refresh tasks" onPress={onRefresh} hitSlop={8}>
          <Icon name="RefreshCw" size={14} color={colors.foregroundMuted} />
        </Pressable>
      </View>
      {rows.map((row) => (
        <View
          key={row.id}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            minHeight: 28,
            paddingLeft: 12 + row.depth * 16,
            paddingRight: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          }}
        >
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: row.completed, disabled: row.completed }}
            accessibilityLabel={row.completed ? `Completed: ${row.text}` : `Complete: ${row.text}`}
            disabled={row.completed || completingId === row.id}
            onPress={() => onComplete(row.id)}
            hitSlop={8}
          >
            <Icon
              name={row.completed ? "SquareCheck" : "Square"}
              size={16}
              color={row.completed ? colors.statusSuccess : colors.foregroundMuted}
            />
          </Pressable>
          <Text
            style={{
              flex: 1,
              color: row.completed ? colors.foregroundMuted : colors.foreground,
              fontSize: 13,
              lineHeight: 18,
              textDecorationLine: row.completed ? "line-through" : "none",
            }}
          >
            {row.text || "(empty task)"}
          </Text>
        </View>
      ))}
      {hasMore ? (
        <Text style={{ color: colors.foregroundMuted, fontSize: 12, marginTop: 6 }}>
          This project has more tasks. Open it in Taskade to see all of them.
        </Text>
      ) : null}
    </View>
  );
}
