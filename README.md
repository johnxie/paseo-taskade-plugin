# paseo-taskade-plugin

A [Paseo](https://paseo.sh) plugin for [Taskade](https://www.taskade.com). It lists the tasks of a Taskade project in Paseo, attaches tasks to agent prompts, and adds or completes tasks.

See [OVERVIEW.md](OVERVIEW.md) for features, setup, and data access.

## Install

```bash
paseo plugin add git:johnxie/paseo-taskade-plugin
```

## Setup

Create a personal access token at https://www.taskade.com/settings/api. Paste it on the Taskade screen, or set `TASKADE_API_KEY` in the environment of the Paseo daemon.

## How it works

- `index.server.ts` runs in the Paseo daemon. It calls the Taskade REST API v1 (`https://www.taskade.com/api/v1`) with the token and stores a pasted token in `plugin-data/taskade/settings.json` under the Paseo home directory, with mode 0600.
- `index.client.tsx` adds the Taskade screen, a sidebar item, a Command Center item, a settings screen and the "Taskade task" attachment source.
- `shared/` holds the RPC contracts and the helpers that both sides use.

API reference: https://www.taskade.com/api/documentation/v1

## Development

```bash
npm ci
npm run typecheck
npm test
```

## License

MIT
