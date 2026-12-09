import { useQuery } from "@tanstack/react-query";
import { Text } from "react-native";
import type { PluginSurfaceProps } from "@getpaseo/plugin/client";
import { useRpc } from "@getpaseo/plugin/client";
import { Loading, SettingsAction, SettingsRow, SettingsSection } from "@getpaseo/plugin/client/ui";
import { connectionRpc, disconnectRpc } from "../shared/settings";
import { TokenForm } from "./TokenForm";

export function SettingsScreen({ theme }: PluginSurfaceProps) {
  const getConnection = useRpc(connectionRpc);
  const disconnect = useRpc(disconnectRpc);
  const connection = useQuery({ queryKey: ["taskade", "connection"], queryFn: () => getConnection({}) });

  if (connection.isLoading) return <Loading />;
  if (connection.error) {
    return <Text style={{ color: theme.colors.statusDanger }}>{String(connection.error)}</Text>;
  }

  const source = connection.data?.source ?? "none";
  if (source === "none") {
    return <TokenForm theme={theme} onSaved={() => void connection.refetch()} />;
  }

  return (
    <SettingsSection title="Taskade">
      {source === "environment" ? (
        <SettingsRow
          label="Connected"
          hint="The token comes from TASKADE_API_KEY in the environment of the Paseo daemon. Remove it there to disconnect."
        />
      ) : (
        <SettingsAction
          label="Connected with a saved personal access token"
          hint="Disconnect deletes the token from this Paseo host."
          actionLabel="Disconnect"
          onPress={async () => {
            await disconnect({});
            await connection.refetch();
          }}
        />
      )}
    </SettingsSection>
  );
}
