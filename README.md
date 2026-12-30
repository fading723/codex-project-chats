# Codex Project Chats · 项目会话

在 VS Code 的 Codex 侧栏里，同时浏览多个项目的聊天记录。上方的官方聊天面板和“最近聊天”保持原样，下方的“项目会话”可以独立折叠或拖动调节高度。

```text
项目会话                              搜索   筛选   刷新
  ▸ 设计系统          置顶 · 8
  ▾ 论文              当前 · 3
      实验结果核对    置顶
      修改摘要
      整理参考文献
  ▸ 个人网站          5
```

示意图中的置顶状态在 VS Code 内用图钉表示。此项目是 [xsjk/codex-workspace-filter](https://github.com/xsjk/codex-workspace-filter) 的独立 fork，扩展 ID 为 `fading723.codex-workspace-filter`。本版通过 VS Code 原生树视图实现，不会改写官方扩展。

## 使用

1. 安装桌面版 VS Code 1.110 或更高版本和 [OpenAI Codex](https://marketplace.visualstudio.com/items?itemName=openai.chatgpt)。扩展宿主需要内置 `node:sqlite`。请在可信工作区中使用。
2. 如果以前安装过原版 `xsjk.codex-workspace-filter`，先全局卸载原版并重新加载窗口。若“最近聊天”仍被过滤，可重新安装官方 Codex 扩展以恢复原文件。本版不会替原版执行恢复操作。
3. 在 VS Code 扩展面板的 `…` 菜单选择“从 VSIX 安装”，选择本项目生成的文件，打开 Codex 侧栏。视图被隐藏时，运行“视图: 打开视图”并搜索“项目会话”或“Project Chats”。

| 操作 | 效果 |
| --- | --- |
| 展开文件夹 | 会话按各自的工作目录分组。当前工作区的根目录带“当前”标记，首次显示时自动展开。 |
| 悬停点图钉，或右键选择“置顶” | 置顶的文件夹排在最前，其次是当前工作区和其他最近活跃的文件夹。会话可在所属文件夹内单独置顶。 |
| 右键已置顶项 | 上移、下移或取消置顶。新置顶项默认排在同级置顶列表开头。 |
| 单击会话 | 默认在当前窗口的官方 Codex 编辑器打开。右键可选择在 Codex 侧栏打开。 |
| 点击搜索图标 | 按标题或路径搜索当前视图中的会话，包括折叠文件夹里的记录。 |
| 点击筛选图标 | 在所有项目和当前工作区之间切换，支持多根工作区。此设置只影响本视图。 |
| 点击刷新图标 | 立即重读索引。视图可见时也会每 15 秒检查索引是否有变化。 |

要让单击直接打开侧栏聊天，请在用户设置中把 `codexProjects.openLocation` 改成 `sidebar`。此模式通过 VS Code 链接打开，可能出现确认提示，多窗口下也可能由其他窗口接收。设为 `editor` 可恢复默认行为。

## 数据和兼容性

- 读取当前扩展宿主的 Codex SQLite 索引，按工作目录完整路径分组。子目录独立显示，同名目录会显示父路径。打开另一个项目的会话不会替你切换 VS Code 工作区，继续任务前请确认会话的工作目录。
- 默认按顺序检查 `CODEX_SQLITE_HOME`、`CODEX_HOME` 和 `~/.codex`，使用第一个已配置目录中的 `state_5.sqlite`。采用自定义 `sqlite_home` 时可在用户或远程设置中填写 `codexProjects.databasePath`，值为索引文件绝对路径。此设置只改变列表来源，请与官方 Codex 使用的环境保持一致。
- 显示索引中有标题的未归档交互会话。云端专属、未写入索引、子代理或后台任务可能不在列表中。WSL、SSH 和容器使用对应主机的索引，各环境独立。
- 扩展通过只读连接查询会话 ID、目录、标题、更新时间及分组所需的标记，不读取对话正文或认证文件。标题本身也可能包含敏感内容。目录筛选只控制显示范围。
- 置顶路径、会话 ID 及顺序存储在 VS Code 扩展的 `globalState`，筛选范围保存在 `workspaceState`。不修改 Codex 数据库，不与桌面版的置顶状态同步。
- 官方扩展的视图容器、会话链接或索引结构变更可能影响兼容性。遇到问题时仍可使用原来的“最近聊天”。卸载本扩展无需恢复官方文件。

## 开发和验证

本项目使用 CommonJS 和 Node.js 内置模块，无运行时 npm 依赖。使用 Node.js 24 在仓库根目录运行以下命令。

```sh
npm test
npx --yes @vscode/vsce@4.1.1 package --no-dependencies --out codex-project-chats-0.1.0.vsix
```

运行 `npm run test:smoke` 前，将环境变量 `VSCODE_EXECUTABLE` 设为 VS Code 桌面可执行文件的绝对路径。该测试会打开隔离的扩展开发窗口，使用临时用户目录、模拟索引和模拟的 Codex 视图及编辑器，验证两个侧栏、置顶、范围切换和会话路由。它不验证真实账号登录和服务端恢复会话的流程。

## License

MIT. Original project © 2026 xsjk. See [LICENSE](LICENSE).
