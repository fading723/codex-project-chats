"use strict";

const vscode = require("vscode");
const { directory, groupProjects } = require("./lib/projects");
const { pinStore } = require("./lib/pins");
const { databasePath, fingerprint, readIndex } = require("./lib/index-reader");

const viewIds = ["codexProjects.folders", "codexProjects.secondaryFolders"];

function roots() {
    return (vscode.workspace.workspaceFolders ?? []).map(folder => folder.uri.fsPath);
}

function treeItem(node) {
    const { TreeItem, TreeItemCollapsibleState: state, ThemeIcon, l10n } = vscode;
    if (node.kind === "folder") {
        const item = new TreeItem(node.name, node.current ? state.Expanded : state.Collapsed);
        item.id = "folder:" + node.key;
        item.contextValue = node.pinned ? "pinnedFolder" : "folder";
        item.iconPath = new ThemeIcon(node.pinned ? "pinned" : "folder");
        item.description = [
            node.current && l10n.t("Current"), node.children.length.toString(),
            node.duplicate && node.parent,
        ].filter(Boolean).join(" · ");
        item.tooltip = node.fullPath;
        return item;
    }
    const label = node.title.replace(/\s+/g, " ");
    const item = new TreeItem(label);
    item.id = "thread:" + node.id;
    item.contextValue = node.pinned ? "pinnedThread" : "thread";
    item.iconPath = new ThemeIcon(node.pinned ? "pinned" : "comment");
    item.tooltip = [label, node.cwd, new Date(node.updatedAt).toLocaleString()].join("\n");
    item.command = {
        command: "codexProjects.openThread", title: l10n.t("Open in Codex"), arguments: [node.id],
    };
    return item;
}

async function openThread(id, target = vscode.workspace.getConfiguration("codexProjects").get("openLocation")) {
    if (typeof id !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
        return vscode.window.showWarningMessage(vscode.l10n.t("Invalid Codex conversation ID."));
    }
    const path = "/local/" + id;
    try {
        if (target === "sidebar") {
            const uri = vscode.Uri.from({ scheme: vscode.env.uriScheme, authority: "openai.chatgpt", path });
            if (!await vscode.env.openExternal(uri)) throw new Error("Route declined");
        } else {
            const uri = vscode.Uri.from({ scheme: "openai-codex", authority: "route", path });
            await vscode.commands.executeCommand("vscode.openWith", uri, "chatgpt.conversationEditor",
                { preview: false, preserveFocus: false });
        }
    } catch {
        vscode.window.showErrorMessage(vscode.l10n.t("Cannot open this chat. Check the Codex extension and refresh the list."));
    }
}

function activate(context) {
    const { window, workspace, commands, l10n } = vscode;
    const { subscriptions, globalState, workspaceState } = context;
    const changed = new vscode.EventEmitter();
    let currentOnly = workspaceState.get("currentOnly", false);
    let folders = [];
    let threads = [];
    let lastRead;
    let readError;
    let generation = 0;
    let loading = false;
    let disposed = false;

    const provider = {
        onDidChangeTreeData: changed.event,
        getTreeItem: treeItem,
        getChildren: node => node ? node.children ?? [] : folders,
    };
    const views = viewIds.map(id => window.createTreeView(id, { treeDataProvider: provider }));
    const visible = () => views.some(view => view.visible);
    const pins = pinStore(globalState);
    let renderedPins;

    function render() {
        const workspaceRoots = roots();
        const noFolder = currentOnly && !workspaceRoots.length;
        const message = readError || (noFolder
            ? l10n.t("Open a workspace or choose Show All Folders.") : undefined);
        for (const view of views) view.message = message;
        renderedPins = pins.read();
        folders = message ? [] : groupProjects(threads, workspaceRoots, renderedPins, currentOnly);
        changed.fire(undefined);
    }

    async function refresh(force = true) {
        if (disposed || (!force && (loading || !visible()))) return;
        const request = ++generation;
        loading = true;
        try {
            const setting = workspace.getConfiguration("codexProjects").get("databasePath");
            const file = databasePath(setting);
            const stamp = await fingerprint(file);
            if (disposed || request !== generation) return;
            if (!force && stamp === lastRead) {
                if (pins.read() !== renderedPins) render();
                return;
            }
            const rows = await readIndex(file);
            if (disposed || request !== generation) return;
            lastRead = stamp;
            threads = rows;
            readError = undefined;
            render();
        } catch (error) {
            if (disposed || request !== generation) return;
            lastRead = undefined;
            threads = [];
            readError = error.code === "ENOENT"
                ? l10n.t("No Codex index found. Start a chat or check codexProjects.databasePath.")
                : l10n.t("Cannot read the Codex index. Check the database path and VS Code version, then refresh.");
            render();
        } finally {
            if (request === generation) loading = false;
        }
    }

    async function setScope(enabled) {
        currentOnly = enabled;
        await workspaceState.update("currentOnly", enabled);
        await commands.executeCommand("setContext", "codexProjects.currentOnly", enabled);
        render();
    }

    async function changePin(node, action) {
        if (!node || !["thread", "folder"].includes(node.kind)) return;
        const list = node.kind === "folder" ? "folders" : "threads";
        const siblings = node.kind === "folder" ? folders :
            folders.find(folder => folder.key === directory(node.cwd).key)?.children;
        if (!siblings?.some(item => item.key === node.key)) return;
        await pins.change(list, node.key, action, siblings.map(item => item.key));
        render();
    }

    async function search() {
        await refresh();
        const items = folders.flatMap(folder => folder.children.map(thread => ({
            label: thread.title.replace(/\s+/g, " "),
            description: folder.fullPath,
            id: thread.id,
        })));
        if (!items.length) return window.showInformationMessage(readError || l10n.t("No chats in this view."));
        const result = await window.showQuickPick(items, {
            placeHolder: l10n.t("Search by title or folder path"), matchOnDescription: true,
        });
        if (result) await openThread(result.id);
    }

    const handlers = {
        refresh: () => refresh(), search, openThread: id => openThread(id),
        openSidebar: node => openThread(node?.id, "sidebar"),
        openEditor: node => openThread(node?.id, "editor"),
        currentOnly: () => setScope(true), all: () => setScope(false),
    };
    for (const action of ["pin", "unpin", "up", "down"]) {
        handlers[action] = node => changePin(node, action);
    }
    for (const [name, handler] of Object.entries(handlers)) {
        subscriptions.push(commands.registerCommand("codexProjects." + name, handler));
    }

    const timer = setInterval(() => refresh(false), 15000);
    subscriptions.push(
        changed, ...views,
        ...views.map(view => view.onDidChangeVisibility(() => refresh(false))),
        workspace.onDidChangeWorkspaceFolders(render),
        workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration("codexProjects.databasePath")) refresh();
        }),
        window.onDidChangeWindowState(event => { if (event.focused) refresh(false); }),
        { dispose() { disposed = true; clearInterval(timer); } },
    );
    commands.executeCommand("setContext", "codexProjects.currentOnly", currentOnly);
    refresh(false);
    if (context.extensionMode === vscode.ExtensionMode.Test) {
        return { getFolders: () => folders, visible };
    }
}

module.exports = { activate };
