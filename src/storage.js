// Persists entries as JSON. GRANA_FILE overrides the default file, next to app.js.
import { readFileSync, renameSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { StorageError } from "./errors.js";

const DATA_FILE = process.env.GRANA_FILE || join(import.meta.dirname, "..", "grana-data.json");

export function loadEntries() {
  let text;
  try {
    text = readFileSync(DATA_FILE, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw StorageError(`Não foi possível ler o arquivo de dados: ${DATA_FILE}`, { cause: error });
  }

  return parseEntries(text);
}

function parseEntries(text) {
  const message = `O arquivo de dados está corrompido: ${DATA_FILE}`;
  let entries;
  try {
    entries = JSON.parse(text);
  } catch (error) {
    throw new StorageError(message, { cause: error });
  }

  if (!Array.isArray(entries)) {
    throw new StorageError(message);
  }

  return entries;
}

// Writes to a temporary file and renames it, so a crash never leaves half a file.
export function saveEntries(entries) {
  const tempFile = `${DATA_FILE}.tmp`;
  try {
    writeFileSync(tempFile, JSON.stringify(entries, null, 2) + "\n");
    renameSync(tempFile, DATA_FILE);
  } catch (error) {
    throw new StorageError(`Não foi possível salvar o arquivo de dados: ${DATA_FILE}`, { cause: error });
  } finally {
    rmSync(tempFile, { force: true });
  }
}