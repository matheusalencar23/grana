// Persists entries as JSON in a file next to app.js.

import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DATA_FILE = join(import.meta.dirname, "..", "grana-data.json");

export function loadEntries() {
    try {
        const text = readFileSync(DATA_FILE, "utf8");
        return JSON.parse(text);
    } catch (error) {
        if (error.code === "ENOENT") return [];
        throw error;
    }
}

// Writes to a temporary file and renames it, so a crash never leaves half a file.
export function saveEntries(entries) {
    const tempFile = `${DATA_FILE}.tmp`;
    writeFileSync(tempFile, JSON.stringify(entries, null, 2) + "\n");
    renameSync(tempFile, DATA_FILE);
}