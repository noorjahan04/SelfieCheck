import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JsonStore } from './jsonStore';
import { addSubmission } from './records';

const ID = '00000000-0000-4000-8000-000000000001';
const link = () => ({ tokenHash: 'hash', expiresAt: new Date('2026-11-28T10:30:00Z') });

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'selfiecheck-store-'));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('JsonStore', () => {
  it('starts empty when there is no data file', () => {
    const store = new JsonStore(dir);
    expect(store.read((db) => db.submissions.length)).toBe(0);
  });

  it('keeps what a finished transaction wrote, even after a restart', () => {
    const store = new JsonStore(dir);
    store.transaction(({ db }) => {
      addSubmission(db, { firstName: 'Asha', lastName: 'Rao' }, link());
    });

    const reopened = new JsonStore(dir);
    const [row] = reopened.read((db) => db.submissions);
    expect(row.firstName).toBe('Asha');
    expect(row.status).toBe('LINK_SENT');
  });

  it('turns saved dates back into real dates', () => {
    const store = new JsonStore(dir);
    store.transaction(({ db }) => {
      addSubmission(db, { firstName: 'Asha', lastName: 'Rao' }, link());
    });

    const [row] = new JsonStore(dir).read((db) => db.submissions);
    expect(row.linkExpiresAt).toBeInstanceOf(Date);
    expect(row.linkExpiresAt.toISOString()).toBe('2026-11-28T10:30:00.000Z');
    expect(row.submittedAt).toBeNull();
  });

  it('throws away every change when the transaction throws', () => {
    const store = new JsonStore(dir);
    expect(() =>
      store.transaction(({ db }) => {
        addSubmission(db, { firstName: 'Asha', lastName: 'Rao' }, link());
        throw new Error('stop');
      }),
    ).toThrow('stop');

    expect(store.read((db) => db.submissions.length)).toBe(0);
    expect(new JsonStore(dir).read((db) => db.lastSequence)).toBe(0);
  });

  it('gives every submission its own, rising reference number', () => {
    const store = new JsonStore(dir);
    const sequences = store.transaction(({ db }) => [
      addSubmission(db, { firstName: 'A', lastName: 'One' }, link()).sequence,
      addSubmission(db, { firstName: 'B', lastName: 'Two' }, link()).sequence,
    ]);
    expect(sequences).toEqual([1, 2]);
  });

  it('stores and returns a selfie', () => {
    const store = new JsonStore(dir);
    store.transaction(({ saveSelfie }) => saveSelfie(ID, Buffer.from([1, 2, 3])));
    expect(Array.from(store.readSelfie(ID) ?? [])).toEqual([1, 2, 3]);
  });

  it('returns nothing for a selfie that does not exist', () => {
    expect(new JsonStore(dir).readSelfie(ID)).toBeNull();
  });

  it('refuses ids that could point outside the selfie folder', () => {
    const store = new JsonStore(dir);
    expect(() => store.readSelfie('../db')).toThrow();
    expect(() =>
      store.transaction(({ saveSelfie }) => saveSelfie('../x', Buffer.alloc(1))),
    ).toThrow();
  });

  it('can be wiped', () => {
    const store = new JsonStore(dir);
    store.transaction(({ db, saveSelfie }) => {
      addSubmission(db, { firstName: 'Asha', lastName: 'Rao' }, link());
      saveSelfie(ID, Buffer.alloc(1));
    });
    store.reset();
    expect(store.read((db) => db.submissions.length)).toBe(0);
    expect(store.readSelfie(ID)).toBeNull();
  });
});
