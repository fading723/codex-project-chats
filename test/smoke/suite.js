"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const threadId = "01939f74-6f2e-785a-9f29-68274297bddf";

async function eventually(check, message) {
    for (let i = 0; i < 100; i++) {
        if (check()) return;
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.fail(message);
}

async function run() {
    const vscode = require("vscode");
    const temp = process.env.SMOKE_DIR;
    assert.equal(process.env.CODEX_HOME, path.join(temp, "codex-home"));
    assert.equal(process.env.CODEX_SQLITE_HOME, process.env.CODEX_HOME);
    const stub = vscode.extensions.getExtension("openai.chatgpt");
    assert.equal(path.relative(temp, stub.extensionPath), path.join("extensions", "openai.chatgpt-1.0.0"));
    const editor = await stub.activate();
    const fork = vscode.extensions.getExtension("fading723.codex-workspace-filter");
    const api = await fork.activate();
    const execute = (...args) => vscode.commands.executeCommand(...args);
    await execute("codexProjects.folders.focus");
    await eventually(() => api.visible() && editor["chatgpt.sidebarView"]?.visible,
        "The main sidebar must show Codex and Project Chats together");
    await execute("codexProjects.refresh");
    await eventually(() => api.getFolders().some(folder =>
        path.relative(temp, folder.fullPath) === "test project" && folder.children.some(item => item.id === threadId)
    ), "Synthetic conversation missing from the test project");
    const names = () => api.getFolders().map(folder => folder.name);
    assert.deepEqual(names(), ["test project", "other"]);
    await execute("codexProjects.pin", api.getFolders()[1]);
    assert.deepEqual(names(), ["other", "test project"]);
    await execute("codexProjects.currentOnly");
    assert.deepEqual(names(), ["test project"]);
    const older = api.getFolders()[0].children[1];
    await execute("codexProjects.pin", older);
    await execute("codexProjects.all");
    await execute("codexProjects.refresh");
    assert.deepEqual(names(), ["other", "test project"]);
    assert.equal(api.getFolders()[1].children[0].id, older.id);
    await execute("codexProjects.unpin", api.getFolders()[0]);
    assert.deepEqual(names(), ["test project", "other"]);
    await execute("setContext", "chatgpt.doesNotSupportSecondarySidebar", false);
    await execute("codexProjects.secondaryFolders.focus");
    await eventually(() => api.visible() && editor["chatgpt.sidebarSecondaryView"]?.visible,
        "The secondary sidebar must show Codex and Project Chats together");
    await execute("codexProjects.refresh");
    assert.deepEqual(api.getFolders().map(({ name, current, pinned }) => [name, current, pinned]),
        [["test project", true, false], ["other", false, false]]);
    assert.ok(api.getFolders()[0].children[0].pinned);
    await execute("codexProjects.openThread", threadId);
    await eventually(() => editor.opened, "Codex editor did not receive the conversation");
    assert.equal(editor.opened, `openai-codex://route/local/${threadId}`);
    // This global setting is scoped to the temporary VS Code profile created by run.js.
    await vscode.workspace.getConfiguration("codexProjects")
        .update("openLocation", "sidebar", vscode.ConfigurationTarget.Global);
    await execute("codexProjects.openThread", older.id);
    await eventually(() => editor.sidebarRoute === "/local/" + older.id,
        "The sidebar did not receive the selected chat");
    assert.equal(editor.opened, `openai-codex://route/local/${threadId}`);
    fs.writeFileSync(path.join(temp, "passed"), "ok");
}

module.exports = { run, threadId };
