import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export const saveTokenRpc = defineRpc({
  name: "settings.save-token",
  input: z.object({ token: z.string().trim().min(1, "A personal access token is required") }),
  output: z.object({ ok: z.boolean() }),
});

/** `environment` means the daemon reads `TASKADE_API_KEY`, which the app cannot remove. */
export const connectionRpc = defineRpc({
  name: "settings.connection",
  input: z.object({}),
  output: z.object({ connected: z.boolean(), source: z.enum(["environment", "saved", "none"]) }),
});

export const disconnectRpc = defineRpc({
  name: "settings.disconnect",
  input: z.object({}),
  output: z.object({ ok: z.boolean() }),
});

export const SelectionSchema = z.object({
  workspaceId: z.string().nullable(),
  projectId: z.string().nullable(),
  projectName: z.string().nullable(),
  showCompleted: z.boolean(),
});

export type Selection = z.infer<typeof SelectionSchema>;

export const getSelectionRpc = defineRpc({
  name: "settings.get-selection",
  input: z.object({}),
  output: SelectionSchema,
});

export const saveSelectionRpc = defineRpc({
  name: "settings.save-selection",
  input: SelectionSchema.partial(),
  output: SelectionSchema,
});
