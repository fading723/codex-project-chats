"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const os = require("node:os");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { databasePath, fingerprint, readIndex } = require("../lib/index-reader");

test("select absolute index path without resolving relative settings against a workspace", () => {
    const env = { CODEX_HOME: os.tmpdir(), CODEX_SQLITE_HOME: path.join(os.tmpdir(), "sqlite") };
    const db = path.join(env.CODEX_HOME, "test.sqlite");
    assert.equal(databasePath(db, env), db);
    assert.equal(databasePath("", env), path.join(env.CODEX_SQLITE_HOME, "state_5.sqlite"));
    assert.equal(databasePath("", { CODEX_HOME: os.tmpdir() }), path.join(os.tmpdir(), "state_5.sqlite"));
    assert.throws(() => databasePath("./relative.sqlite", env));
});

test("worker sees new rows in the WAL while a writer is connected", async t => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), "codex-wal-"));
    const filename = path.join(temp, "example.sqlite");
    const db = new DatabaseSync(filename);
    t.after(() => {
        db.close();
        fs.rmSync(temp, { recursive: true, force: true });
    });
    db.exec("PRAGMA journal_mode=WAL; CREATE TABLE threads(id, cwd, title, updated_at, archived)");
    const stamp = await fingerprint(filename);
    assert.deepEqual(await readIndex(filename), []);
    db.exec("INSERT INTO threads VALUES('id', '/project', 'Hello', 1, 0)");
    assert.notEqual(await fingerprint(filename), stamp);
    assert.deepEqual(await readIndex(filename), [{ id: "id", cwd: "/project", title: "Hello", updatedAt: 1000 }]);
});
