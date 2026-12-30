"use strict";

const path = require("node:path");
const os = require("node:os");
const { stat } = require("node:fs/promises");
const { Worker, isMainThread, parentPort, workerData } = require("node:worker_threads");

function databasePath(setting, env = process.env) {
    const filename = setting || path.join(env.CODEX_SQLITE_HOME || env.CODEX_HOME
        || path.join(os.homedir(), ".codex"), "state_5.sqlite");
    // Never resolve a relative path against an arbitrary workspace.
    if (!path.isAbsolute(filename)) throw new Error("Expected an absolute database path");
    return filename;
}

async function fingerprint(filename) {
    const files = await Promise.all([filename, filename + "-wal"].map(async file => {
        try {
            const info = await stat(file);
            return [info.ino, info.size, info.mtimeMs];
        } catch (error) {
            if (file !== filename && error.code === "ENOENT") return null;
            throw error;
        }
    }));
    return JSON.stringify([filename, ...files]);
}

// A large history or busy database must not block the VS Code extension host.
function readIndex(filename) {
    return new Promise((resolve, reject) => {
        const worker = new Worker(__filename, { workerData: filename });
        worker.once("message", resolve);
        worker.once("error", reject);
        worker.once("exit", code => {
            if (code !== 0) reject(new Error("History reader exited"));
        });
    });
}

if (!isMainThread && parentPort && typeof workerData === "string") {
    parentPort.postMessage(require("./history").readThreads(workerData));
}

module.exports = { databasePath, fingerprint, readIndex };
