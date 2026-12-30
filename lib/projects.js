"use strict";

const path = require("node:path");

// Codex stores Windows paths with and without the extended-length prefix.
// Never case-fold a POSIX path, or combine projects just because their names match.
function directory(cwd) {
    const windows = /^(?:[a-z]:[\\/]|\\\\)/i.test(cwd);
    const api = windows ? path.win32 : path.posix;
    const raw = windows ? cwd.replace(/^\\\\\?\\UNC\\/i, "\\\\").replace(/^\\\\\?\\/, "") : cwd;
    let fullPath = api.normalize(raw);
    if (fullPath !== api.parse(fullPath).root && fullPath.endsWith(api.sep)) {
        fullPath = fullPath.slice(0, -1);
    }
    return {
        key: windows ? fullPath.toLowerCase() : fullPath,
        fullPath,
        name: api.basename(fullPath) || fullPath,
        parent: api.dirname(fullPath),
    };
}

function changePins(keys, key, action, siblings = keys) {
    const result = keys.slice();
    const index = result.indexOf(key);
    if (action === "pin" && index < 0) result.unshift(key);
    if (action === "unpin" && index >= 0) result.splice(index, 1);
    if (index >= 0 && (action === "up" || action === "down")) {
        // The persisted pin list also contains other projects and archived chats.
        const visible = new Set(siblings);
        const step = action === "up" ? -1 : 1;
        let to = index + step;
        while (to >= 0 && to < result.length && !visible.has(result[to])) to += step;
        if (to >= 0 && to < result.length) {
            [result[index], result[to]] = [result[to], result[index]];
        }
    }
    return result;
}

function groupProjects(threads, roots, pins, currentOnly = false) {
    const folderRank = new Map(pins.folders.map((key, i) => [key, i]));
    const threadRank = new Map(pins.threads.map((key, i) => [key, i]));
    const groups = new Map();

    function add(dir, current) {
        const folder = {
            ...dir, kind: "folder", current, children: [],
            pinned: folderRank.has(dir.key), updatedAt: 0,
        };
        groups.set(dir.key, folder);
        return folder;
    }

    for (const root of roots) add(directory(root), true);
    for (const thread of threads) {
        if (!thread.cwd) continue;
        const dir = directory(thread.cwd);
        if (currentOnly && !groups.has(dir.key)) continue;
        const folder = groups.get(dir.key) ?? add(dir, false);
        folder.updatedAt = Math.max(folder.updatedAt, thread.updatedAt);
        folder.children.push({
            ...thread, kind: "thread", key: thread.id, pinned: threadRank.has(thread.id),
        });
    }

    const folders = [...groups.values()];
    const names = new Set();
    const duplicate = new Set();
    for (const folder of folders) {
        if (names.has(folder.name)) duplicate.add(folder.name);
        names.add(folder.name);
        folder.children.sort((a, b) =>
            (threadRank.get(a.key) ?? Infinity) - (threadRank.get(b.key) ?? Infinity)
            || b.updatedAt - a.updatedAt);
    }
    for (const folder of folders) folder.duplicate = duplicate.has(folder.name);
    return folders.sort((a, b) =>
        (folderRank.get(a.key) ?? Infinity) - (folderRank.get(b.key) ?? Infinity)
        || Number(b.current) - Number(a.current)
        || b.updatedAt - a.updatedAt
        || a.fullPath.localeCompare(b.fullPath));
}

module.exports = { directory, groupProjects, changePins };
