import fs from 'node:fs/promises';
import path from 'node:path';
import type { DatabaseSchema } from './types';
import { SEED_DATA } from './seed';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureDbFile(): Promise<void> {
  try {
    await fs.access(DB_FILE);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_FILE, JSON.stringify(SEED_DATA, null, 2), 'utf8');
  }
}

export async function readDb(): Promise<DatabaseSchema> {
  await ensureDbFile();
  const raw = await fs.readFile(DB_FILE, 'utf8');
  try {
    return JSON.parse(raw) as DatabaseSchema;
  } catch {
    // Recover gracefully if store.json was partially edited
    await fs.writeFile(DB_FILE, JSON.stringify(SEED_DATA, null, 2), 'utf8');
    return structuredClone(SEED_DATA);
  }
}

export async function updateDb<T>(
  mutator: (db: DatabaseSchema) => T | Promise<T>
): Promise<T> {
  const run = async (): Promise<T> => {
    const db = await readDb();
    const result = await mutator(db);
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
    return result;
  };

  const next = writeQueue.then(run, run);
  writeQueue = next.catch(() => undefined);
  return next;
}