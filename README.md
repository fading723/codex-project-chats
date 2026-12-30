# Codex Project Chats · 项目会话

简体中文 · [English](README.en.md) · [下载 v1.0.0 安装包](https://github.com/fading723/codex-project-chats/releases/download/v1.0.0/codex-project-chats-1.0.0.vsix)

在 VS Code 的 Codex 侧栏中，按文件夹浏览多个项目的聊天记录。把常用项目置顶，展开文件夹就能继续上次的会话。**项目会话**与官方聊天面板上下排列，原有的“最近聊天”菜单保持可用。

<img src="docs/project-chats-zh.png" width="520" alt="项目会话示意图，设计系统文件夹与文档站下的检查失效链接会话已置顶">

*示意图使用虚构项目。图钉标记置顶项，数字表示文件夹中的会话数。*

## 安装

1. 在桌面版 VS Code 1.110 或更高版本中安装 [OpenAI Codex](https://marketplace.visualstudio.com/items?itemName=openai.chatgpt)，打开可信工作区。扩展宿主需要内置 `node:sqlite`。
2. 下载 [codex-project-chats-1.0.0.vsix](https://github.com/fading723/codex-project-chats/releases/download/v1.0.0/codex-project-chats-1.0.0.vsix)。在 VS Code 的“扩展”面板中选择 **… → 从 VSIX 安装**，然后选择下载的文件。
3. 打开 Codex 侧栏，展开 **项目会话**。若看不到，在命令面板运行 `View: Open View`（视图：打开视图），搜索“项目会话”或“Project Chats”。

**Remote-SSH、WSL 与开发容器**需要在对应的远程窗口完成安装。请在“扩展”面板的远程主机分组中确认两个扩展均已启用。远程窗口读取该主机的会话索引，本机窗口读取本机索引。

### 实测环境

| 运行环境 | VS Code | 官方 Codex 扩展（`openai.chatgpt`） |
| --- | --- | --- |
| Windows x64 本机 | `1.151.0` | `26.1209.41427` |
| Remote-SSH 连接 Linux x64 | 客户端和服务器均为 `1.151.0` | `26.1212.42035` |

以上版本组合用于验证按文件夹分组、置顶和打开会话。表中的 Codex 版本指 VS Code 扩展版本。本机后来升级至 Codex 扩展 `26.1218.102019`，该版本仅确认安装成功。

## 使用

| 目标 | 操作 |
| --- | --- |
| 固定常用项目 | 悬停后点击图钉，或右键选择 **置顶**。置顶的文件夹排在最前，其次是当前工作区的文件夹，其余按最近活动排序。 |
| 固定单条会话 | 在会话上点击图钉，让它排在所属文件夹的顶部。右键已置顶的文件夹或会话，可上移、下移或取消置顶。 |
| 切换查看范围 | 点击筛选图标，在 **只看当前工作区** 与 **显示所有文件夹** 之间切换。多根工作区会保留所有根目录。 |
| 查找聊天 | 点击搜索图标，按标题或文件夹路径查找当前范围内的会话。折叠的文件夹也会参与搜索。 |
| 打开会话 | 单击默认在当前窗口的 Codex 编辑器中打开。右键可以选择另一个打开位置。切换会话不会切换 VS Code 工作区，继续操作前请确认工作目录。 |
| 更新列表 | 点击刷新图标立即重读索引。视图可见时，扩展每 15 秒检查一次索引变化。 |

## 设置

如果希望单击会话时直接在 Codex 侧栏打开，请将以下配置加入 **用户设置** 或对应主机的 **远程设置**。

```json
{
  "codexProjects.openLocation": "sidebar"
}
```

- `codexProjects.openLocation` 默认为 `editor`。选用 `sidebar` 时，VS Code 可能要求确认打开链接。若多窗口下跳错窗口，可右键选择 **在 Codex 编辑器中打开**。
- `codexProjects.databasePath` 默认为空。扩展依次取 `CODEX_SQLITE_HOME`、`CODEX_HOME` 和 `~/.codex` 中第一个已设置的目录，读取其中的 `state_5.sqlite`。如果 Codex 使用自定义索引，请填写该文件在扩展宿主上的绝对路径。此设置只控制列表来源，请与官方 Codex 使用的索引保持一致。

## 常见问题

**为什么有的会话没显示？** 先切回“显示所有文件夹”并刷新。扩展按完整工作目录分组，子目录单独列出，同名目录会显示父路径。列表只包含索引中有标题、未归档的交互会话。云端专属会话、尚未写入索引的会话和子代理任务不会出现。

**为什么能看到标题，却打不开会话？** 如果 Codex 提示 `already has an active writer`，请等另一窗口或客户端中的任务完成，关闭那里的会话后再试。若多条会话都无法打开，请核对当前主机、索引路径和官方 Codex 扩展版本。

## 数据与隐私

项目会话以只读方式查询会话 ID、工作目录、标题、更新时间及筛选标记。它不会读取聊天正文或认证文件，也不会修改官方扩展文件。打开会话时，由官方 Codex 扩展加载内容。

项目会话与 Codex 桌面版各自保存置顶列表。VS Code 的 `globalState` 保存置顶路径、会话 ID 和排列顺序，`workspaceState` 保存当前工作区的筛选范围。筛选只影响显示。标题和路径可能包含敏感信息，分享屏幕前请检查列表。

## 开发与测试

使用 Node.js 24，在仓库根目录运行以下命令。运行集成测试前，请将 `VSCODE_EXECUTABLE` 设为 VS Code 桌面可执行文件的绝对路径。

```sh
npm test
npm run test:smoke
npm run package
```

向 `main` 推送、创建版本标签或提交拉取请求时，GitHub Actions 会运行单元测试并打包 VSIX。正式安装包请从 [Releases](https://github.com/fading723/codex-project-chats/releases) 下载。

集成测试使用独立的 VS Code 测试窗口、临时索引和模拟的 Codex 视图与编辑器，覆盖侧栏、置顶、筛选和会话跳转。真实账号登录与历史恢复需在实际使用环境中验证。

## 许可

本项目采用 [MIT 许可证](LICENSE)。
