# Handoff: list the Taskade plugin on paseo.sh/plugins

This repo is private. The Paseo registry accepts only a public GitHub repo or a public npm package,
and a person must file the submission form. Do the steps below in order.

## State on 2026-12-09

- Plugin id `taskade`, version 0.1.0, built against `@getpaseo/plugin` 0.20.3 (latest on npm that day).
- `npm run typecheck` and `npm test` pass (see the commit message of the head commit for counts).
- The server code ran against the live Taskade API with a test account and a scratch project,
  which was archived after: connect, list projects, add 2 tasks, list, complete 1, list open
  tasks, search for the attachment, list folders. All calls returned 200.
- Not done: a run inside the Paseo app. The `paseo` CLI and app were not available on the build
  machine, so there is no screenshot yet.

## 1. Smoke test in Paseo (about 10 minutes)

1. Install Paseo 0.20 or later from https://paseo.sh and turn on **Settings > Plugins > Enable plugins**.
2. Clone this repo, then run `npm ci && npm run typecheck && npm test`.
3. Run `paseo plugin install /absolute/path/to/paseo-taskade-plugin`, then `paseo plugin ls`.
   The row for `taskade` must show `running`.
4. Open **Taskade** in the sidebar. Paste a personal access token of a test account, pick a
   folder and a scratch project, add a task, and complete it.
5. In an agent composer, open the attachment picker, choose **Taskade task**, and attach a task.
6. If something fails, read the plugin log from the three-dot menu on the plugin row.

## 2. Add one screenshot (the reviewer asks for one on a visual plugin)

1. Set the Paseo language to English. Use the scratch project with placeholder tasks only.
2. Take a screenshot of the Taskade screen. Save it as `assets/screenshot.png` (PNG, no SVG).
3. In `paseo-plugin.json`, add `"media": ["assets/screenshot.png"]` after `"icon"`.
4. Commit: `git add assets/screenshot.png paseo-plugin.json && git commit -m "docs: add listing screenshot"`.

## 3. Remove this file and publish the repo

1. `git rm HANDOFF.md && git commit -m "chore: remove handoff notes"`
2. Optional: to list the plugin as `taskade/taskade` instead of `johnxie/taskade`, transfer the repo
   to the `taskade` organization first (`gh api repos/johnxie/paseo-taskade-plugin/transfer -f new_owner=taskade`),
   then change the `repository.url` in `package.json` and the install line in `README.md` to the new owner.
   The registry uses the GitHub owner as the first part of the id.
3. `gh repo edit johnxie/paseo-taskade-plugin --visibility public --accept-visibility-change-consequences`
4. `git tag v0.1.0 && git push origin main v0.1.0`

## 4. Submit to the registry

Open https://github.com/getpaseo/plugins/issues/new?template=submit-plugin.yml and fill in:

| Field | Answer |
| --- | --- |
| Title | `Taskade` |
| Source | `https://github.com/johnxie/paseo-taskade-plugin/tree/v0.1.0` (use the new owner if you transferred the repo) |
| Categories | Tick **Sidebar** first, then **Utils** |

The form has no free-text field. The bot opens a review PR, usually within 30 minutes, and the
review bot answers on that PR. The Notion plugin went from submission to listing in about one day.

## 5. After the submission

- Reply on the review PR, not on the issue. Answer only what the reviewer asks.
- Likely asks: a screenshot (step 2), a newer commit pin after a fix (push, tag `v0.1.1`, and give
  the reviewer the tag), or a change to the overview. `OVERVIEW.md` follows the registry rules:
  no install commands, no em dashes, sentence case.
- Git updates are manual. For each new release, push a tag and open a new submission with that tag.

## Facts used in the listing

- REST API v1 base `https://www.taskade.com/api/v1`, personal access token as Bearer, created at
  https://www.taskade.com/settings/api. Works on every Taskade plan.
- Rate limit: 40 requests per 60 seconds per IP address (from the API reference).
- `TASKADE_API_KEY` is the same variable name that the Taskade MCP package uses.
