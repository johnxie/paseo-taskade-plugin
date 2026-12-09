import { useCallback, useState } from "react";
import { Text } from "react-native";
import { useRpc } from "@getpaseo/plugin/client";
import type { PluginTheme } from "@getpaseo/plugin";
import { SettingsAction, SettingsInput, SettingsSection } from "@getpaseo/plugin/client/ui";
import { saveTokenRpc } from "../shared/settings";

interface TokenFormProps {
  theme: PluginTheme;
  onSaved?: () => void;
}

export function TokenForm({ theme, onSaved }: TokenFormProps) {
  const [token, setToken] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const saveToken = useRpc(saveTokenRpc);

  const handleSave = useCallback(async () => {
    setSaving(true);
    setMessage(null);
    try {
      await saveToken({ token: token.trim() });
      setMessage("Connected.");
      onSaved?.();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Could not save the token.");
    } finally {
      setSaving(false);
    }
  }, [token, saveToken, onSaved]);

  return (
    <SettingsSection title="Taskade">
      <SettingsInput
        label="Personal access token"
        hint="Checked with Taskade, then stored on this Paseo host in a file only your user can read."
        placeholder="tskdp_..."
        initialValue={token}
        onChangeText={setToken}
        secureTextEntry
        disabled={saving}
      />
      <SettingsAction
        label="Connect Taskade"
        actionLabel={saving ? "Checking..." : "Connect"}
        onPress={handleSave}
        disabled={saving || token.trim().length === 0}
      />
      {message ? <Text style={{ color: theme.colors.foreground }}>{message}</Text> : null}
    </SettingsSection>
  );
}
