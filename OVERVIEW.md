Taskade brings the tasks of a Taskade project into Paseo. You can read the open tasks of a project, add a task, mark a task complete, and attach a task to an agent prompt.

## What it adds

- **Taskade screen.** A sidebar item and a Command Center item open a screen where you pick a folder and a project. Folders show as "Workspace / Folder", and each workspace has a Home folder. The screen lists the open tasks of that project in project order, with subtasks indented. Turn on **Show completed tasks** to see completed tasks too. Mark a task complete with its checkbox, add a task at the end of the project, or open the project in Taskade.
- **Attach Taskade tasks.** From the composer, search the open tasks of the project you picked on the Taskade screen and attach one to a prompt. The attachment gives the agent the task text, the project name, the status, the parent task and a link to the project.
- **Settings.** The plugin settings show whether Taskade is connected and let you disconnect a saved token.

## Setup

Create a personal access token in Taskade under Settings, API. Paste it on the Taskade screen or in the plugin settings, or set `TASKADE_API_KEY` in the environment of the Paseo daemon. A token saved in the app takes precedence over the environment variable. The plugin checks a pasted token with Taskade before it saves it.

Personal access tokens and the REST API work on every Taskade plan, Free included.

## Data access

- The daemon sends your token to `https://www.taskade.com/api/v1` to list your workspaces, folders and projects, read the tasks of the selected project, add a task and complete a task. It makes no other network requests.
- A token entered in the app is saved, with the selected folder and project, in `plugin-data/taskade/settings.json` under the Paseo home directory. The file is created readable only by your user. A token from `TASKADE_API_KEY` is never written to disk.
- When you attach a task, its text, project name, status, parent task and project link go to the agent provider you choose.

## Limits

- Authentication is by personal access token only.
- The screen and the attachment search read the first 200 tasks of a project. When a project has more, the screen says so and links to the project in Taskade.
- Search covers only the project selected on the Taskade screen.
- The Taskade API allows 40 requests per 60 seconds for each IP address. When the limit is reached, the plugin shows the wait time.
