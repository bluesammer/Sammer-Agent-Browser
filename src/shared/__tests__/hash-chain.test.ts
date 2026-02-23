import { describe, it, expect } from 'vitest';
import { calculateEntryHash, verifyHashChain } from '../hash-chain';
import { LogEntry } from '../schemas';
import { normalizeUrl } from '../url-normalize';

describe('Hash Chain', () => {
  const createLogEntry = (id: string, prevHash?: string): Omit<LogEntry, 'entryHash'> => ({
    id,
    timestamp: Date.now(),
    actionId: `action-${id}`,
    actionType: 'click',
    tabId: 'tab-1',
    url: 'https://example.com',
    normalizedUrl: normalizeUrl('https://example.com'),
    decision: 'ALLOW',
    result: 'SUCCESS',
    prevHash,
  });

  it('should calculate entry hash', () => {
    const entry = createLogEntry('entry-1');
    const hash = calculateEntryHash(entry);
    
    expect(hash).toBeTruthy();
    expect(hash.length).toBe(64); // SHA-256 hex string
  });

  it('should produce same hash for same entry', () => {
    const entry = createLogEntry('entry-1');
    const hash1 = calculateEntryHash(entry);
    const hash2 = calculateEntryHash(entry);
    
    expect(hash1).toBe(hash2);
  });

  it('should produce different hash when prevHash changes', () => {
    const entry1 = createLogEntry('entry-1');
    const hash1 = calculateEntryHash(entry1);
    
    const entry2 = createLogEntry('entry-2', hash1);
    const hash2 = calculateEntryHash(entry2);
    
    expect(hash1).not.toBe(hash2);
  });

  it('should verify valid hash chain', () => {
    const entry1 = createLogEntry('entry-1');
    const hash1 = calculateEntryHash(entry1);
    const fullEntry1: LogEntry = { ...entry1, entryHash: hash1 };

    const entry2 = createLogEntry('entry-2', hash1);
    const hash2 = calculateEntryHash(entry2);
    const fullEntry2: LogEntry = { ...entry2, entryHash: hash2 };

    const result = verifyHashChain([fullEntry1, fullEntry2]);
    
    expect(result.valid).toBe(true);
    expect(result.errors.length).toBe(0);
  });

  it('should detect tampered hash', () => {
    const entry1 = createLogEntry('entry-1');
    const hash1 = calculateEntryHash(entry1);
    const fullEntry1: LogEntry = { ...entry1, entryHash: hash1 };

    const entry2 = createLogEntry('entry-2', hash1);
    const hash2 = calculateEntryHash(entry2);
    const fullEntry2: LogEntry = { ...entry2, entryHash: 'tampered-hash' };

    const result = verifyHashChain([fullEntry1, fullEntry2]);
    
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('should detect broken prevHash chain', () => {
    const entry1 = createLogEntry('entry-1');
    const hash1 = calculateEntryHash(entry1);
    const fullEntry1: LogEntry = { ...entry1, entryHash: hash1 };

    const entry2 = createLogEntry('entry-2', 'wrong-prev-hash');
    const hash2 = calculateEntryHash(entry2);
    const fullEntry2: LogEntry = { ...entry2, entryHash: hash2, prevHash: 'wrong-prev-hash' };

    const result = verifyHashChain([fullEntry1, fullEntry2]);
    
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('PrevHash chain broken'))).toBe(true);
  });
});
