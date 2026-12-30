"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const manifest = require("../package.json");

test("existing VS Code installations can upgrade in place", () => {
    assert.equal(manifest.publisher + "." + manifest.name, "fading723.codex-workspace-filter");
    assert.ok(manifest.contributes.configuration.properties["codexProjects.openLocation"].enum.includes("sidebar"));
    assert.ok(fs.existsSync(path.resolve(__dirname, "..", manifest.icon)));
});

test("both languages provide every manifest label and share the same keys", () => {
    const en = require("../package.nls.json");
    const zh = require("../package.nls.zh-cn.json");
    assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort());
    for (const [, key] of JSON.stringify(manifest).matchAll(/"%([a-zA-Z]+)%"/g)) {
        assert.ok(en[key] && zh[key], "Missing translation for " + key);
    }
});

test("both READMEs point to the packaged release and include the other language", () => {
    const base = manifest.repository.url.replace(/\.git$/, "");
    const artifact = "codex-project-chats-" + manifest.version + ".vsix";
    const link = base + "/releases/download/v" + manifest.version + "/" + artifact;
    assert.ok(manifest.scripts.package.includes(artifact));
    for (const name of ["README.md", "README.en.md"]) {
        const document = fs.readFileSync(path.resolve(__dirname, "..", name), "utf8");
        assert.ok(document.includes(link), "Stale download link in " + name);
        assert.ok(document.includes(name === "README.md" ? "(README.en.md)" : "(README.md)"));
        for (const [, image] of document.matchAll(/<img src="([^"]+)"/g)) {
            assert.ok(fs.existsSync(path.resolve(__dirname, "..", image)), "Missing illustration " + image);
        }
    }
});
