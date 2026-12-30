# Codex Project Chats

[简体中文](README.md) · English · [Download v1.0.0](https://github.com/fading723/codex-project-chats/releases/download/v1.0.0/codex-project-chats-1.0.0.vsix)

Browse Codex conversations across projects in the VS Code sidebar. Pin the folders you use most, expand a project, and pick up a chat where you left off. **Project Chats** sits alongside the Codex chat panel and keeps the existing Recent Chats menu available.

<img src="docs/project-chats-en.png" width="520" alt="Project Chats preview showing a pinned design-system project, the current docs folder and a pinned conversation">

*Illustration with example projects. A pin marks a pinned folder or chat. The number next to a folder is its chat count.*

## Installation

1. Install [OpenAI Codex](https://marketplace.visualstudio.com/items?itemName=openai.chatgpt) in VS Code Desktop 1.110 or later and open a trusted workspace. The extension host needs built-in `node:sqlite` support.
2. Download [codex-project-chats-1.0.0.vsix](https://github.com/fading723/codex-project-chats/releases/download/v1.0.0/codex-project-chats-1.0.0.vsix). In the Extensions view, choose **… → Install from VSIX** and select the file.
3. Open the Codex sidebar and expand **Project Chats**. If the view is hidden, run `View: Open View` from the Command Palette and search for “Project Chats”.

**Using Remote-SSH, WSL, or a dev container?** Install from the connected window. In the Extensions view, check that both extensions are enabled under the remote host. A remote window reads that host’s chat index. A local window reads the local index.

### Tested environments

| Environment | VS Code | Official Codex extension (`openai.chatgpt`) |
| --- | --- | --- |
| Windows x64, local | `1.151.0` | `26.1209.41427` |
| Linux x64 over Remote-SSH | `1.151.0` on both client and server | `26.1212.42035` |

Folder grouping, pinning, and opening chats were tested with these combinations. The Codex versions refer to the VS Code extension. The Windows installation was later updated to `26.1218.102019`. Only installation was verified for that version.

## Use the view

| Goal | Action |
| --- | --- |
| Keep a project handy | Hover over a folder and click the pin icon, or right-click and choose **Pin**. Pinned folders come first, followed by current workspace folders and then other projects in order of recent activity. |
| Pin a conversation | Pin a chat to the top of its folder. Right-click any pinned folder or chat to move it up, move it down, or unpin it. |
| Change the scope | Use the filter icon to switch between **Show Only Current Workspace** and **Show All Folders**. The workspace filter includes every root in a multi-root workspace. |
| Find a chat | Search by title or folder path across the current scope, including collapsed folders. |
| Open a chat | By default, a click opens the chat in the current window’s Codex editor. Right-click to choose the other location. Opening a chat leaves the VS Code workspace unchanged, so check the working directory before continuing. |
| Refresh the list | Click **Refresh** to reread the index. While the view is visible, it checks for index changes every 15 seconds. |

## Settings

To open chats in the Codex sidebar on click, add this to your **User** settings or the appropriate **Remote** settings.

```json
{
  "codexProjects.openLocation": "sidebar"
}
```

- `codexProjects.openLocation` defaults to `editor`. With `sidebar`, VS Code may ask you to confirm a link. If the link opens in a different window, right-click the chat and choose **Open in Codex Editor**.
- `codexProjects.databasePath` defaults to an empty string. The extension reads `state_5.sqlite` from the first configured directory in this order — `CODEX_SQLITE_HOME`, `CODEX_HOME`, then `~/.codex`. For a custom index, enter its absolute file path on the extension host. This setting only changes the list source. Use the same index as the Codex extension.

## Troubleshooting

**Why is a chat missing?** Choose **Show All Folders** and refresh. Each distinct working directory gets its own group, including subdirectories. When folders share a name, the view shows their parent paths. Only titled, unarchived interactive chats in the index appear. Cloud-only chats, unindexed chats, and subagent tasks are excluded.

**Why can I see a chat but not open it?** If Codex reports `already has an active writer`, let the task finish and close the chat in the other window or client before trying again. If multiple chats fail to open, check the active host, the index path, and the Codex extension version.

## Data and privacy

Project Chats reads conversation IDs, working directories, titles, timestamps, and filtering flags through a read-only SQLite connection. It leaves chat bodies, authentication files, and the official extension’s files untouched. The Codex extension loads the conversation when you open it.

Pins are independent of the Codex desktop app. VS Code stores pinned paths, chat IDs, and pin order in `globalState` and the workspace filter in `workspaceState`. Filtering only changes what the view displays. Titles and paths can contain sensitive information, so check the list before sharing your screen.

## Development and testing

Use Node.js 24 and run these commands from the repository root. Before the smoke test, set `VSCODE_EXECUTABLE` to the absolute path of the VS Code desktop executable.

```sh
npm test
npm run test:smoke
npm run package
```

GitHub Actions runs the unit tests and builds a VSIX on pushes to `main`, version tags and pull requests. Download stable builds from [Releases](https://github.com/fading723/codex-project-chats/releases).

The smoke test uses an isolated VS Code window, a temporary index, and mock Codex views and editors. It covers the sidebar, pins, filtering, and chat routing. Verify sign-in and conversation recovery separately in a real environment.

## License

Released under the [MIT License](LICENSE).
