import { createHash } from 'crypto';
import { LogEntry } from './schemas';

/**
 * Calculate hash for a log entry
 */
export function calculateEntryHash(entry: Omit<LogEntry, 'entryHash'>): string {
  const hashInput = [
    entry.id,
    entry.timestamp.toString(),
    entry.actionId,
    entry.actionType,
    entry.tabId,
    entry.url,
    JSON.stringify(entry.normalizedUrl),
    entry.elementSelector || '',
    entry.decision,
    entry.approverIdentity || '',
    entry.approvalReason || '',
    entry.result,
    entry.error || '',
    entry.prevHash || '',
  ].join('|');

  return createHash('sha256').update(hashInput).digest('hex');
}

/**
 * Verify hash chain integrity for a list of log entries
 */
export function verifyHashChain(entries: LogEntry[]): {
  valid: boolean;
  invalidEntries: number[];
  errors: string[];
} {
  const errors: string[] = [];
  const invalidEntries: number[] = [];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];

    // Calculate expected hash
    const expectedHash = calculateEntryHash(entry);

    // Check entry hash
    if (entry.entryHash !== expectedHash) {
      errors.push(`Entry ${i} (id: ${entry.id}): Hash mismatch`);
      invalidEntries.push(i);
      continue;
    }

    // Check prevHash chain (skip first entry)
    if (i > 0) {
      const prevEntry = entries[i - 1];
      if (entry.prevHash !== prevEntry.entryHash) {
        errors.push(`Entry ${i} (id: ${entry.id}): PrevHash chain broken`);
        invalidEntries.push(i);
      }
    } else {
      // First entry should have no prevHash or empty string
      if (entry.prevHash && entry.prevHash !== '') {
        errors.push(`Entry ${i} (id: ${entry.id}): First entry should have empty prevHash`);
        invalidEntries.push(i);
      }
    }
  }

  return {
    valid: errors.length === 0,
    invalidEntries,
    errors,
  };
}
