// Persists entries as JSON. GRANA_FILE overrides the default file, next to app.ts.
import { readFileSync, renameSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { StorageError } from "./errors.ts";
import { isEntry, type Entry } from "./entries.ts";

const DATA_FILE = process.env.GRANA_FILE || join(import.meta.dirname, "..", "grana-data.json");

export function loadEntries(): Entry[] {
  let text: string;
  try {
    text = readFileSync(DATA_FILE, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return []; // first run: no file yet
    throw new StorageError(`Não foi possível ler o arquivo de dados: ${DATA_FILE}`, { cause: error });
  }

  return parseEntries(text);
}

function parseEntries(text: string): Entry[] {
  const message = `O arquivo de dados está corrompido: ${DATA_FILE}`;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new StorageError(message, { cause: error });
  }

  if (!Array.isArray(data) || !data.every(isEntry)) {
    throw new StorageError(message);
  }

  return data;
}

// Writes to a temporary file and renames it, so a crash never leaves half a file.
export function saveEntries(entries: Entry[]): void {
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
