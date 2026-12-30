"use strict";

// VSCODE_EXECUTABLE must point at the VS Code desktop binary, not the CLI shim.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { threadId } = require("./suite");

function seed(home, project) {
    fs.mkdirSync(home);
    fs.mkdirSync(project);
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(path.join(home, "state_5.sqlite"));
    try {
        db.exec("CREATE TABLE threads(id TEXT, cwd TEXT, title TEXT, updated_at INTEGER, archived INTEGER, source TEXT)");
        db.prepare("INSERT INTO threads VALUES (?, ?, 'Synthetic conversation', 1700000000, 0, 'vscode')")
            .run(threadId, project);
        db.prepare("INSERT INTO threads VALUES (?, ?, 'Another project', 1700000050, 0, 'cli')")
            .run("01939f74-6f2e-785a-9f29-68274297bdd0", path.join(home, "other"));
        db.prepare("INSERT INTO threads VALUES (?, ?, 'Older chat', 1700000000, 0, 'vscode')")
            .run("01939f74-6f2e-785a-9f29-68274297bdd1", project);
    } finally {
        db.close();
    }
}

function installStub(extensions) {
    const dir = path.join(extensions, "openai.chatgpt-1.0.0");
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(path.join(__dirname, "stub.js"), path.join(dir, "stub.js"));
    fs.writeFileSync(path.join(dir, "icon.svg"), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>');
    const container = { title: "Codex", icon: "icon.svg" };
    const key = "chatgpt.doesNotSupportSecondarySidebar";
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({
        name: "chatgpt", publisher: "openai", version: "1.0.0", engines: { vscode: "^1.96.2" },
        main: "./stub.js", activationEvents: ["onStartupFinished"],
        contributes: {
            viewsContainers: {
                activitybar: [{ ...container, id: "codexViewContainer", when: key }],
                secondarySidebar: [{ ...container, id: "codexSecondaryViewContainer", when: "!" + key }]
            },
            views: {
                codexViewContainer: [{ id: "chatgpt.sidebarView", type: "webview", name: "Codex", when: key }],
                codexSecondaryViewContainer: [{ id: "chatgpt.sidebarSecondaryView", type: "webview", name: "Codex", when: "!" + key }]
            },
            customEditors: [{
                viewType: "chatgpt.conversationEditor", displayName: "Codex test editor",
                selector: [{ filenamePattern: "openai-codex:/**/*" }]
            }]
        }
    }));
}

function run() {
    const executable = process.env.VSCODE_EXECUTABLE;
    if (!executable || !path.isAbsolute(executable)) throw new Error("Set VSCODE_EXECUTABLE to an absolute VS Code executable path");
    const temp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "codex-projects-smoke-"));
    const project = path.join(temp, "test project");
    const extensions = path.join(temp, "extensions");
    const home = path.join(temp, "codex-home");
    try {
        seed(home, project);
        installStub(extensions);
        const env = { ...process.env, CODEX_HOME: home, CODEX_SQLITE_HOME: home, SMOKE_DIR: temp };
        for (const key of ["ELECTRON_RUN_AS_NODE", "VSCODE_IPC_HOOK_CLI", "VSCODE_PORTABLE"]) delete env[key];
        const result = spawnSync(executable, [
            "--disable-telemetry", "--disable-updates", "--skip-welcome", "--skip-release-notes",
            "--disable-workspace-trust", "--disable-gpu", "--new-window", "--disable-extension", "github.copilot-chat",
            `--user-data-dir=${path.join(temp, "user")}`, `--extensions-dir=${extensions}`,
            `--extensionDevelopmentPath=${path.resolve(__dirname, "../..")}`,
            `--extensionTestsPath=${path.join(__dirname, "suite.js")}`, project
        ], { env, stdio: "inherit", timeout: 90000, windowsHide: true });
        if (result.error) throw result.error;
        if (result.status !== 0 || !fs.existsSync(path.join(temp, "passed"))) {
            throw new Error(`VS Code smoke test did not pass (exit ${result.status})`);
        }
        console.log("VS Code smoke test passed");
    } finally {
        fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
    }
}

if (require.main === module && !process.env.NODE_TEST_CONTEXT) run();
