"use strict";

const { changePins } = require("./projects");

const key = "projectPins.v1";

function pinStore(storage) {
    let current = storage.get(key, { folders: [], threads: [], revision: 0 });

    function read() {
        // VS Code can echo an earlier globalState write after a newer local action.
        // Accept newer values from other windows without undoing the latest click.
        const saved = storage.get(key);
        if (saved && saved.revision > current.revision) current = saved;
        return current;
    }

    async function change(list, id, action, siblings) {
        const previous = read();
        const updated = changePins(previous[list], id, action, siblings);
        const next = {
            ...previous, [list]: updated,
            revision: Math.max(Date.now(), (previous.revision ?? 0) + 1),
        };
        current = next;
        try {
            await storage.update(key, next);
            if (current === next && storage.get(key)?.revision < next.revision) {
                await storage.update(key, next);
            }
        } catch (error) {
            if (current === next) current = previous;
            throw error;
        }
    }

    return { read, change };
}

module.exports = { pinStore };
