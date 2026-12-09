import type { PluginTheme } from "@getpaseo/plugin";
import { ExternalLink } from "@getpaseo/plugin/client/ui";
import { Text, View } from "react-native";
import { TokenForm } from "./TokenForm";

const STEPS = [
  "In Taskade, open Settings, then API, and create a personal access token.",
  "Paste it below, or set TASKADE_API_KEY in the environment of the Paseo daemon.",
  "Pick a workspace and a project. The plugin shows the open tasks of that project.",
];

interface ConnectCardProps {
  theme: PluginTheme;
  onSaved?: () => void;
}

/** Shown in place of the task list until a token exists. */
export function ConnectCard({ theme, onSaved }: ConnectCardProps) {
  const { colors } = theme;
  return (
    <View style={{ gap: 12, padding: 24, maxWidth: 560, width: "100%", alignSelf: "center" }}>
      <Text style={{ color: colors.foreground, fontSize: 18, fontWeight: "700" }}>Connect Taskade</Text>
      {STEPS.map((step, index) => (
        <View key={step} style={{ flexDirection: "row", gap: 10 }}>
          <Text style={{ color: colors.accent, fontWeight: "700" }}>{index + 1}.</Text>
          <Text style={{ color: colors.foregroundMuted, flex: 1 }}>{step}</Text>
        </View>
      ))}
      <ExternalLink href="https://www.taskade.com/settings/api">
        <Text style={{ color: colors.accent }}>Open Taskade API settings</Text>
      </ExternalLink>
      <TokenForm theme={theme} onSaved={onSaved} />
    </View>
  );
}
