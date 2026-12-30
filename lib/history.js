"use strict";

// Only read the local index. Never open rollouts or request conversation bodies.
function readThreads(filename) {
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(filename, { readOnly: true });
    try {
        db.exec("PRAGMA query_only = ON; PRAGMA trusted_schema = OFF");
        const columns = new Set(db.prepare("PRAGMA table_info(threads)").all().map(c => c.name));
        const time = columns.has("updated_at_ms")
            ? "COALESCE(updated_at_ms, updated_at * 1000)" : "updated_at * 1000";
        const filters = ["archived = 0", "trim(cwd) <> ''", "trim(id) <> ''"];
        if (columns.has("attached_thread_parent_id")) filters.push("attached_thread_parent_id IS NULL");
        if (columns.has("thread_source")) filters.push("thread_source IS NULL OR thread_source = 'user'");
        if (columns.has("source")) {
            // Codex stores custom interactive sources as serialized enum values.
            filters.push(`source IN ('cli', 'vscode', 'atlas', 'chatgpt',
                '{"custom":"atlas"}', '{"custom":"chatgpt"}')`);
        }

        // Interpolate only fixed SQL fragments, never column names or data from the file.
        const rows = db.prepare(`
            SELECT id, cwd, title, ${columns.has("name") ? "name" : "NULL"} AS displayName,
                   ${time} AS updatedAt
            FROM threads
            WHERE (${filters.join(") AND (")})
            ORDER BY updatedAt DESC, id DESC
        `).all();
        return rows.map(({ id, cwd, title, displayName, updatedAt }) => ({
            id, cwd, title: displayName?.trim() || title?.trim(), updatedAt
        })).filter(row => row.title);
    } finally {
        db.close();
    }
}

module.exports = { readThreads };
