import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Tab management
  getTabs: () => ipcRenderer.invoke('get-tabs'),
  setTabPolicy: (tabId: string, policy: string) => ipcRenderer.invoke('set-tab-policy', tabId, policy),
  setControlTab: (tabId: string) => ipcRenderer.invoke('set-control-tab', tabId),

  // Policy management
  getDomainPolicies: () => ipcRenderer.invoke('get-domain-policies'),
  addDomainPolicy: (policy: any) => ipcRenderer.invoke('add-domain-policy', policy),
  deleteDomainPolicy: (id: string) => ipcRenderer.invoke('delete-domain-policy', id),

  // Audit logs
  getAuditLogs: (filters?: any) => ipcRenderer.invoke('get-audit-logs', filters),
  verifyLogs: () => ipcRenderer.invoke('verify-logs'),
  exportLogs: (format: 'jsonl' | 'csv') => ipcRenderer.invoke('export-logs', format),

  // Action evaluation and execution
  evaluateAction: (request: any) => ipcRenderer.invoke('evaluate-action', request),
  executeAction: (request: any, approved: boolean) => ipcRenderer.invoke('execute-action', request, approved),

  // Control Tab health
  getControlTabHealth: () => ipcRenderer.invoke('get-control-tab-health'),

  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  updateSettings: (settings: any) => ipcRenderer.invoke('update-settings', settings),
  toggleKillSwitch: () => ipcRenderer.invoke('toggle-kill-switch'),
});

// Type definitions for TypeScript
declare global {
  interface Window {
    electronAPI: {
      getTabs: () => Promise<any[]>;
      setTabPolicy: (tabId: string, policy: string) => Promise<{ success: boolean }>;
      setControlTab: (tabId: string) => Promise<{ success: boolean }>;
      getDomainPolicies: () => Promise<any[]>;
      addDomainPolicy: (policy: any) => Promise<{ success: boolean }>;
      deleteDomainPolicy: (id: string) => Promise<{ success: boolean }>;
      getAuditLogs: (filters?: any) => Promise<any[]>;
      verifyLogs: () => Promise<any>;
      exportLogs: (format: 'jsonl' | 'csv') => Promise<string>;
      evaluateAction: (request: any) => Promise<string>;
      executeAction: (request: any, approved: boolean) => Promise<any>;
      getControlTabHealth: () => Promise<any>;
      getSettings: () => Promise<any>;
      updateSettings: (settings: any) => Promise<{ success: boolean }>;
      toggleKillSwitch: () => Promise<{ success: boolean; killSwitchEnabled: boolean }>;
    };
  }
}
