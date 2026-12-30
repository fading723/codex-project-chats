"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { DatabaseSync } = require("node:sqlite");
const { readThreads } = require("../lib/history");

function fixture(t, sql) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "project-chats-"));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const filename = path.join(dir, "state_5.sqlite");
    if (sql) {
        const db = new DatabaseSync(filename);
        try { db.exec(sql); } finally { db.close(); }
    }
    return filename;
}

test("opening a missing database never creates one", t => {
    const filename = fixture(t);
    assert.throws(() => readThreads(filename));
    assert.equal(fs.existsSync(filename), false);
});

test("older index uses seconds, preserves paths and does not change the file", t => {
    const filename = fixture(t, String.raw`
        CREATE TABLE threads (id TEXT, cwd TEXT, title TEXT, updated_at INTEGER, archived INTEGER);
        INSERT INTO threads VALUES
            ('a', 'E:\work\paper', 'Paper', 10, 0),
            ('b', '/work', 'New', 20, 0),
            ('c', '/work', 'Archived', 30, 1),
            ('d', '/work', '  ', 40, 0);
    `);
    const before = fs.readFileSync(filename);
    assert.deepEqual(readThreads(filename), [
        { id: "b", cwd: "/work", title: "New", updatedAt: 20000 },
        { id: "a", cwd: "E:\\work\\paper", title: "Paper", updatedAt: 10000 },
    ]);
    assert.deepEqual(fs.readFileSync(filename), before);
});

test("interactive chats only, ordered by milliseconds with a seconds fallback", t => {
    const filename = fixture(t, `
        CREATE TABLE threads (
            id TEXT, source TEXT, title TEXT, name TEXT, updated_at_ms INTEGER,
            attached_thread_parent_id TEXT, thread_source TEXT, cwd TEXT DEFAULT '/work',
            updated_at INTEGER DEFAULT 10, archived INTEGER DEFAULT 0
        );
        INSERT INTO threads (id, source, title, name, updated_at_ms, attached_thread_parent_id, thread_source)
        VALUES
            ('a', 'cli', 'Old', 'Renamed', 10034, NULL, NULL),
            ('b', 'vscode', 'Task', '  ', NULL, NULL, 'user'),
            ('c', '{"custom":"chatgpt"}', 'Desktop', NULL, 10056, NULL, NULL),
            ('d', 'vscode', 'Attached', NULL, 10066, 'c', NULL),
            ('e', 'cli', 'Child', NULL, 10070, NULL, 'subagent'),
            ('f', '{"subagent":"review"}', 'Review', NULL, 10080, NULL, NULL),
            ('g', 'exec', 'Batch', NULL, 10090, NULL, NULL);
    `);
    assert.deepEqual(readThreads(filename), [
        { id: "c", cwd: "/work", title: "Desktop", updatedAt: 10056 },
        { id: "a", cwd: "/work", title: "Renamed", updatedAt: 10034 },
        { id: "b", cwd: "/work", title: "Task", updatedAt: 10000 },
    ]);
});
