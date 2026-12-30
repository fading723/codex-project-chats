"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { directory, groupProjects, changePins } = require("../lib/projects");

const noPins = { folders: [], threads: [] };
function row(id, cwd, updatedAt = 0) {
    return { id, cwd, title: id, updatedAt };
}

test("Windows drive aliases, extended-length paths and UNC paths share a folder", () => {
    const projects = groupProjects([
        row("a", "\\\\?\\C:\\Work\\Paper"),
        row("b", "c:/work/Paper/"),
        row("c", "\\\\?\\UNC\\Server\\Share\\Paper"),
        row("d", "\\\\server\\share\\paper"),
    ], ["C:\\Work\\Paper"], noPins);
    assert.equal(projects.length, 2);
    assert.deepEqual(projects.map(p => p.children.length), [2, 2]);
    assert.equal(projects[0].fullPath, "C:\\Work\\Paper");
    assert.equal(projects[0].current, true);
    assert.equal(directory("C:\\").key, "c:\\");
    assert.equal(directory("/").key, "/");
});

test("same names remain separate, POSIX case and nested directories are distinct", () => {
    const projects = groupProjects([
        row("a", "/team/Paper"), row("b", "/mine/Paper"), row("c", "/mine/paper"),
        row("d", "/team/Paper/notes"),
    ], [], noPins);
    assert.equal(projects.length, 4);
    assert.deepEqual(projects.filter(p => p.duplicate).map(p => p.parent).sort(), ["/mine", "/team"]);
});

test("pinned folders first, then active projects, then recent history", () => {
    const rows = [
        row("older", "/work", 2), row("new", "/work", 9),
        row("other", "/other", 100), row("p", "/pin", 1), row("y", "/yesterday", 10),
        row("middle", "/work", 5),
    ];
    const pins = { folders: ["/pin", "/not-present"], threads: ["older"] };
    const groups = groupProjects(rows, ["/work"], pins);
    assert.deepEqual(groups.map(f => f.key), ["/pin", "/work", "/other", "/yesterday"]);
    assert.deepEqual(groups[1].children.map(t => t.id), ["older", "new", "middle"]);
    assert.equal(groups[1].children[0].pinned, true);
    assert.equal(groups[0].pinned, true);
});

test("workspace-only mode supports multiple roots and empty windows", () => {
    const rows = [row("a", "/a"), row("other", "/other"), row("sub", "/a/sub")];
    const result = groupProjects(rows, ["/a/", "/b"], noPins, true);
    assert.deepEqual(result.map(f => f.key), ["/a", "/b"]);
    assert.equal(result[1].children.length, 0);
    assert.equal(groupProjects(rows, [], noPins, true).length, 0);
    assert.equal(groupProjects(rows, [], noPins).length, 3);
});

test("pin actions are idempotent and move only among visible siblings", () => {
    const pins = ["one", "hidden", "two"];
    assert.deepEqual(changePins(pins, "two", "up", ["one", "two"]), ["two", "hidden", "one"]);
    assert.deepEqual(changePins(pins, "one", "down", ["one", "two"]), ["two", "hidden", "one"]);
    assert.deepEqual(changePins(pins, "two", "down"), pins);
    assert.deepEqual(changePins(pins, "new", "pin"), ["new", ...pins]);
    assert.deepEqual(changePins(pins, "two", "pin"), pins);
    assert.deepEqual(changePins(pins, "two", "unpin"), ["one", "hidden"]);
    assert.deepEqual(pins, ["one", "hidden", "two"]);
});
