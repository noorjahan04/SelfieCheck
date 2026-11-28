import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Database } from './types';

const DATE_KEYS = new Set([
  'createdAt',
  'linkExpiresAt',
  'linkOpenedAt',
  'submittedAt',
  'reviewedAt',
  'finalizedAt',
  'sentBackAt',
]);

const SELFIE_ID = /^[0-9a-f-]{36}$/;

export function emptyDatabase(): Database {
  return { version: 1, lastSequence: 0, users: [], submissions: [], auditEntries: [] };
}

function reviveDates(key: string, value: unknown): unknown {
  return DATE_KEYS.has(key) && typeof value === 'string' ? new Date(value) : value;
}

export interface Transaction {
  /** A private copy of the data. Changes only become real if the callback finishes. */
  db: Database;
  saveSelfie(submissionId: string, jpeg: Buffer): void;
}

/**
 * A tiny file-based database (one JSON file plus one JPEG per selfie).
 *
 * Every change runs inside `transaction`. Node runs the callback to the end before anything
 * else happens, so two requests can never interleave. If the callback throws, nothing is
 * saved. That is what makes rules like "a link works once" safe without a real database.
 */
export class JsonStore {
  private data: Database;
  private readonly file: string;
  private readonly selfieDir: string;

  constructor(dir: string) {
    this.file = join(dir, 'db.json');
    this.selfieDir = join(dir, 'selfies');
    mkdirSync(this.selfieDir, { recursive: true });
    this.data = existsSync(this.file)
      ? (JSON.parse(readFileSync(this.file, 'utf8'), reviveDates) as Database)
      : emptyDatabase();
  }

  /** Read-only access. Do not change what you get back; use `transaction` for that. */
  read<T>(query: (db: Readonly<Database>) => T): T {
    return query(this.data);
  }

  transaction<T>(change: (tx: Transaction) => T): T {
    const draft = structuredClone(this.data);
    const result = change({
      db: draft,
      saveSelfie: (submissionId, jpeg) => writeFileSync(this.selfiePath(submissionId), jpeg),
    });
    this.persist(draft);
    this.data = draft;
    return result;
  }

  readSelfie(submissionId: string): Buffer | null {
    const path = this.selfiePath(submissionId);
    return existsSync(path) ? readFileSync(path) : null;
  }

  /** Wipes everything. Used by the seed script only. */
  reset(): void {
    rmSync(this.selfieDir, { recursive: true, force: true });
    mkdirSync(this.selfieDir, { recursive: true });
    const empty = emptyDatabase();
    this.persist(empty);
    this.data = empty;
  }

  private selfiePath(submissionId: string): string {
    if (!SELFIE_ID.test(submissionId)) throw new Error('Invalid submission id');
    return join(this.selfieDir, `${submissionId}.jpg`);
  }

  private persist(db: Database): void {
    const temporary = `${this.file}.tmp`;
    writeFileSync(temporary, JSON.stringify(db));
    renameSync(temporary, this.file);
  }
}
