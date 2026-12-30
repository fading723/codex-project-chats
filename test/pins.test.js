"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { pinStore } = require("../lib/pins");

test("a delayed storage event cannot re-pin a folder after switching views", async () => {
    let stored;
    const storage = {
        get: (_, fallback) => stored ?? fallback,
        update: async (_, value) => { stored = structuredClone(value); },
    };
    const pins = pinStore(storage);
    await pins.change("folders", "/docs", "pin");
    const earlier = stored;
    await pins.change("threads", "new", "pin");
    await pins.change("folders", "/docs", "unpin");
    const latest = stored;
    stored = earlier;
    assert.deepEqual(pins.read().folders, []);
    assert.deepEqual(pins.read().threads, ["new"]);
    stored = latest;
    const secondWindow = pinStore(storage);
    assert.deepEqual(secondWindow.read(), pins.read());
    await secondWindow.change("folders", "/notes", "pin");
    assert.deepEqual(pins.read().folders, ["/notes"]);
});
