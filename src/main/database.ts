import { app } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { LogEntry, DomainPolicy, ScheduledJob } from '../shared/schemas';
import { calculateEntryHash } from '../shared/hash-chain';

interface DatabaseData {
  logEntries: LogEntry[];
  domainPolicies: DomainPolicy[];
  scheduledJobs: ScheduledJob[];
}

export class DatabaseService {
  private dbPath: string;
  private data: DatabaseData;

  constructor(dbPath?: string) {
    this.dbPath = dbPath || path.join(app.getPath('userData'), 'sammer-agent-browser.json');
    this.data = this.loadData();
  }

  private loadData(): DatabaseData {
    try {
      if (fs.existsSync(this.dbPath)) {
        const content = fs.readFileSync(this.dbPath, 'utf-8');
        return JSON.parse(content);
      }
    } catch (error) {
      console.error('Error loading database:', error);
    }
    return {
      logEntries: [],
      domainPolicies: [],
      scheduledJobs: [],
    };
  }

  private saveData(): void {
    try {
      const dir = path.dirname(this.dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.dbPath, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (error) {
      console.error('Error saving database:', error);
    }
  }

  // Log Entry Operations
  addLogEntry(entry: Omit<LogEntry, 'entryHash'>): LogEntry {
    // Get previous hash
    const prevEntry = this.data.logEntries.length > 0
      ? this.data.logEntries[this.data.logEntries.length - 1]
      : null;

    const prevHash = prevEntry?.entryHash || undefined;

    // Calculate hash
    const entryHash = calculateEntryHash({ ...entry, prevHash });

    const fullEntry: LogEntry = {
      ...entry,
      prevHash,
      entryHash,
    };

    this.data.logEntries.push(fullEntry);
    this.saveData();

    return fullEntry;
  }

  getLogEntries(filters?: {
    tabId?: string;
    actionType?: string;
    decision?: string;
    limit?: number;
    offset?: number;
  }): LogEntry[] {
    let entries = [...this.data.logEntries].reverse(); // Most recent first

    if (filters?.tabId) {
      entries = entries.filter((e) => e.tabId === filters.tabId);
    }
    if (filters?.actionType) {
      entries = entries.filter((e) => e.actionType === filters.actionType);
    }
    if (filters?.decision) {
      entries = entries.filter((e) => e.decision === filters.decision);
    }

    if (filters?.offset) {
      entries = entries.slice(filters.offset);
    }
    if (filters?.limit) {
      entries = entries.slice(0, filters.limit);
    }

    return entries;
  }

  getAllLogEntries(): LogEntry[] {
    return [...this.data.logEntries];
  }

  // Domain Policy Operations
  addDomainPolicy(policy: DomainPolicy): void {
    const index = this.data.domainPolicies.findIndex((p) => p.id === policy.id);
    if (index >= 0) {
      this.data.domainPolicies[index] = policy;
    } else {
      this.data.domainPolicies.push(policy);
    }
    this.saveData();
  }

  getDomainPolicies(): DomainPolicy[] {
    return [...this.data.domainPolicies];
  }

  deleteDomainPolicy(id: string): void {
    this.data.domainPolicies = this.data.domainPolicies.filter((p) => p.id !== id);
    this.saveData();
  }

  // Scheduled Job Operations
  addScheduledJob(job: ScheduledJob): void {
    const index = this.data.scheduledJobs.findIndex((j) => j.id === job.id);
    if (index >= 0) {
      this.data.scheduledJobs[index] = job;
    } else {
      this.data.scheduledJobs.push(job);
    }
    this.saveData();
  }

  getScheduledJobs(): ScheduledJob[] {
    return [...this.data.scheduledJobs];
  }

  updateScheduledJob(id: string, updates: Partial<ScheduledJob>): void {
    const index = this.data.scheduledJobs.findIndex((j) => j.id === id);
    if (index >= 0) {
      this.data.scheduledJobs[index] = { ...this.data.scheduledJobs[index], ...updates };
      this.saveData();
    }
  }

  close(): void {
    this.saveData();
  }
}
