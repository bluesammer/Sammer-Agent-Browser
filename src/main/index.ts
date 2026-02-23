import { app, BrowserWindow, ipcMain, session } from 'electron';
import path from 'path';
import { randomUUID } from 'crypto';
import { DatabaseService } from './database';
import { PolicyEngine, PolicyEngineContext } from '../shared/policy-engine';
import {
  AgentActionRequest,
  DomainPolicy,
  TabPolicy,
  PolicyDecision,
  ApprovalResponse,
  AppSettings,
  ControlTabHealth,
} from '../shared/schemas';
import { normalizeUrl } from '../shared/url-normalize';

// Global state
let mainWindow: BrowserWindow | null = null;
let db: DatabaseService;
let policyEngine: PolicyEngine;
let tabPolicies: Map<string, TabPolicy> = new Map();
let domainPolicies: DomainPolicy[] = [];
let controlTabId: string | null = null;
let settings: AppSettings = {
  allowAgentOutsideControlTab: false,
  killSwitchEnabled: false,
  rateLimitPerMinute: 60,
  cooldownAfterDenies: 30000,
};
let controlTabHealth: ControlTabHealth | null = null;
let actionRateLimiter: Map<string, number[]> = new Map(); // tabId -> timestamps

async function createWindow(): Promise<void> {
  // Create human session partition
  const humanSession = session.fromPartition('persist:human');

  // Create agent session partition (isolated)
  const agentSession = session.fromPartition('persist:agent', { cache: false });

  // Hardening: Deny permissions by default for agent session
  agentSession.setPermissionRequestHandler((webContents, permission, callback) => {
    // Default deny all permissions
    callback(false);
  });

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    title: 'Sammer Agent Browser, built for OpenClaw',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      session: humanSession, // Human session for main window
    },
  });

  const isDev = !app.isPackaged;

  if (isDev) {
    console.log('isDev', true);
    console.log('loading', 'http://localhost:3000');
    await mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    const rendererPath = path.join(__dirname, '../../renderer/index.html');
    console.log('isDev', false);
    console.log('loading', rendererPath);
    await mainWindow.loadFile(rendererPath);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function initializePolicyEngine(): void {
  const context: PolicyEngineContext = {
    tabPolicies,
    domainPolicies,
    controlTabId,
    allowAgentOutsideControlTab: settings.allowAgentOutsideControlTab,
    killSwitchEnabled: settings.killSwitchEnabled,
  };
  policyEngine = new PolicyEngine(context);
}

// IPC Handlers

ipcMain.handle('get-tabs', async () => {
  // Return list of tabs (simplified - in real implementation, track BrowserView tabs)
  return Array.from(tabPolicies.keys()).map((tabId) => ({
    id: tabId,
    title: `Tab ${tabId}`,
    url: 'about:blank',
    policy: tabPolicies.get(tabId)?.policy || 'ASK_EVERY_TIME',
    isControlTab: tabPolicies.get(tabId)?.isControlTab || false,
  }));
});

ipcMain.handle('set-tab-policy', async (_, tabId: string, policy: string) => {
  const current = tabPolicies.get(tabId) || { tabId, policy: 'ASK_EVERY_TIME', isControlTab: false };
  tabPolicies.set(tabId, { ...current, policy: policy as any });
  initializePolicyEngine();
  return { success: true };
});

ipcMain.handle('set-control-tab', async (_, tabId: string) => {
  // Unset previous control tab
  if (controlTabId) {
    const prev = tabPolicies.get(controlTabId);
    if (prev) {
      tabPolicies.set(controlTabId, { ...prev, isControlTab: false });
    }
  }

  // Set new control tab
  controlTabId = tabId;
  const current = tabPolicies.get(tabId) || { tabId, policy: 'ASK_EVERY_TIME', isControlTab: false };
  tabPolicies.set(tabId, { ...current, isControlTab: true });

  // Initialize health status
  controlTabHealth = {
    tabId,
    status: 'DISCONNECTED',
    reconnectAttempts: 0,
  };

  initializePolicyEngine();
  return { success: true };
});

ipcMain.handle('get-domain-policies', async () => {
  return domainPolicies;
});

ipcMain.handle('add-domain-policy', async (_, policy: DomainPolicy) => {
  domainPolicies.push(policy);
  db.addDomainPolicy(policy);
  initializePolicyEngine();
  return { success: true };
});

ipcMain.handle('delete-domain-policy', async (_, id: string) => {
  domainPolicies = domainPolicies.filter((p) => p.id !== id);
  db.deleteDomainPolicy(id);
  initializePolicyEngine();
  return { success: true };
});

ipcMain.handle('get-audit-logs', async (_, filters?: any) => {
  return db.getLogEntries(filters);
});

ipcMain.handle('evaluate-action', async (_, request: AgentActionRequest): Promise<PolicyDecision> => {
  // Check rate limiting
  const now = Date.now();
  const tabActions = actionRateLimiter.get(request.tabId) || [];
  const recentActions = tabActions.filter((ts) => now - ts < 60000); // Last minute

  if (recentActions.length >= settings.rateLimitPerMinute) {
    // Rate limit exceeded
    db.addLogEntry({
      id: randomUUID(),
      timestamp: now,
      actionId: request.id,
      actionType: request.actionType,
      tabId: request.tabId,
      url: request.url,
      normalizedUrl: request.normalizedUrl,
      elementSelector: request.elementSelector,
      decision: 'DENY',
      result: 'DENIED',
      error: 'Rate limit exceeded',
    });
    return 'DENY';
  }

  // Record action timestamp
  tabActions.push(now);
  actionRateLimiter.set(request.tabId, tabActions);

  // Evaluate policy
  const decision = policyEngine.evaluateAction(request);
  return decision;
});

ipcMain.handle('execute-action', async (_, request: AgentActionRequest, approved: boolean) => {
  const now = Date.now();
  const result = approved ? 'SUCCESS' : 'DENIED';

    // Log action
    db.addLogEntry({
      id: randomUUID(),
    timestamp: now,
    actionId: request.id,
    actionType: request.actionType,
    tabId: request.tabId,
    url: request.url,
    normalizedUrl: request.normalizedUrl,
    elementSelector: request.elementSelector,
    decision: approved ? 'ALLOW' : 'DENY',
    result,
  });

  // In real implementation, execute action via Playwright/CDP
  // For MVP, just log it
  console.log('Action executed:', { request, approved, result });

  return { success: approved, result };
});

ipcMain.handle('get-control-tab-health', async () => {
  return controlTabHealth;
});

ipcMain.handle('get-settings', async () => {
  return settings;
});

ipcMain.handle('update-settings', async (_, newSettings: Partial<AppSettings>) => {
  settings = { ...settings, ...newSettings };
  initializePolicyEngine();
  return { success: true };
});

ipcMain.handle('toggle-kill-switch', async () => {
  settings.killSwitchEnabled = !settings.killSwitchEnabled;
  initializePolicyEngine();
  return { success: true, killSwitchEnabled: settings.killSwitchEnabled };
});

ipcMain.handle('verify-logs', async () => {
  const entries = db.getAllLogEntries();
  const { verifyHashChain } = await import('../shared/hash-chain');
  return verifyHashChain(entries);
});

ipcMain.handle('export-logs', async (_, format: 'jsonl' | 'csv') => {
  const entries = db.getAllLogEntries();
  if (format === 'jsonl') {
    return entries.map((e) => JSON.stringify(e)).join('\n');
  } else {
    // CSV format
    const headers = [
      'id',
      'timestamp',
      'actionId',
      'actionType',
      'tabId',
      'url',
      'decision',
      'result',
      'entryHash',
    ];
    const rows = entries.map((e) => [
      e.id,
      e.timestamp,
      e.actionId,
      e.actionType,
      e.tabId,
      e.url,
      e.decision,
      e.result,
      e.entryHash,
    ]);
    return [headers, ...rows].map((row) => row.join(',')).join('\n');
  }
});

// App lifecycle
app.whenReady().then(async () => {
  db = new DatabaseService();
  
  // Load domain policies from DB
  domainPolicies = db.getDomainPolicies();
  
  initializePolicyEngine();
  await createWindow();

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    db.close();
    app.quit();
  }
});

app.on('before-quit', () => {
  db.close();
});
