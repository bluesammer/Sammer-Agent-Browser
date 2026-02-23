import { z } from 'zod';

// Policy Types
export const PolicyTypeSchema = z.enum(['ALLOW_AGENT', 'BLOCK_AGENT', 'ASK_EVERY_TIME']);
export type PolicyType = z.infer<typeof PolicyTypeSchema>;

// Action Types
export const ActionTypeSchema = z.enum([
  'click',
  'type',
  'navigate',
  'submit',
  'download',
  'upload',
  'open_new_tab',
  'clipboard_read',
  'clipboard_write',
  'storage_access',
]);
export type ActionType = z.infer<typeof ActionTypeSchema>;

// Sensitive Actions (always prompt unless persistent allow exists)
export const SENSITIVE_ACTIONS: ActionType[] = [
  'submit',
  'upload',
  'open_new_tab',
  'clipboard_read',
  'clipboard_write',
  'storage_access',
];

// Tab Policy
export const TabPolicySchema = z.object({
  tabId: z.string(),
  policy: PolicyTypeSchema,
  isControlTab: z.boolean(),
});
export type TabPolicy = z.infer<typeof TabPolicySchema>;

// Domain Policy
export const DomainPolicySchema = z.object({
  id: z.string(),
  domain: z.string(),
  path: z.string().optional(),
  pathRegex: z.string().optional(),
  actionTypes: z.array(ActionTypeSchema).optional(),
  policy: PolicyTypeSchema,
  createdAt: z.number(),
  updatedAt: z.number(),
});
export type DomainPolicy = z.infer<typeof DomainPolicySchema>;

// Normalized URL
export const NormalizedUrlSchema = z.object({
  scheme: z.string(),
  host: z.string(),
  port: z.number().optional(),
  path: z.string(),
  query: z.string().optional(),
  // Fragment is stripped during normalization
});
export type NormalizedUrl = z.infer<typeof NormalizedUrlSchema>;

// Agent Action Request
export const AgentActionRequestSchema = z.object({
  id: z.string(),
  actionType: ActionTypeSchema,
  tabId: z.string(),
  url: z.string(),
  normalizedUrl: NormalizedUrlSchema,
  elementSelector: z.string().optional(),
  elementText: z.string().optional(),
  elementFingerprint: z.string().optional(),
  value: z.string().optional(),
  timestamp: z.number(),
});
export type AgentActionRequest = z.infer<typeof AgentActionRequestSchema>;

// Policy Decision
export const PolicyDecisionSchema = z.enum(['ALLOW', 'DENY', 'PROMPT']);
export type PolicyDecision = z.infer<typeof PolicyDecisionSchema>;

// Approval Request
export const ApprovalRequestSchema = z.object({
  actionId: z.string(),
  actionType: ActionTypeSchema,
  tabId: z.string(),
  url: z.string(),
  normalizedUrl: NormalizedUrlSchema,
  elementDetails: z.string().optional(),
  riskLevel: z.enum(['low', 'medium', 'high']),
  requiresReason: z.boolean(),
});
export type ApprovalRequest = z.infer<typeof ApprovalRequestSchema>;

// Approval Response
export const ApprovalResponseSchema = z.object({
  actionId: z.string(),
  decision: z.enum(['APPROVE_ONCE', 'APPROVE_TAB', 'APPROVE_PERSISTENT', 'DENY']),
  reason: z.string().optional(),
  approverIdentity: z.string(),
  timestamp: z.number(),
});
export type ApprovalResponse = z.infer<typeof ApprovalResponseSchema>;

// Approval Token (single-use, bound to action)
export const ApprovalTokenSchema = z.object({
  token: z.string(),
  actionId: z.string(),
  tabId: z.string(),
  actionType: ActionTypeSchema,
  normalizedUrl: NormalizedUrlSchema,
  elementFingerprint: z.string().optional(),
  expiresAt: z.number(),
  used: z.boolean(),
});
export type ApprovalToken = z.infer<typeof ApprovalTokenSchema>;

// Log Entry
export const LogEntrySchema = z.object({
  id: z.string(),
  timestamp: z.number(),
  actionId: z.string(),
  actionType: ActionTypeSchema,
  tabId: z.string(),
  url: z.string(),
  normalizedUrl: NormalizedUrlSchema,
  elementSelector: z.string().optional(),
  decision: PolicyDecisionSchema,
  approverIdentity: z.string().optional(),
  approvalReason: z.string().optional(),
  result: z.enum(['SUCCESS', 'DENIED', 'ERROR', 'CANCELLED']),
  error: z.string().optional(),
  prevHash: z.string().optional(),
  entryHash: z.string(),
});
export type LogEntry = z.infer<typeof LogEntrySchema>;

// Control Tab Health Status
export const ControlTabHealthSchema = z.object({
  tabId: z.string(),
  status: z.enum(['CONNECTED', 'DISCONNECTED', 'RECONNECTING']),
  lastHeartbeat: z.number().optional(),
  reconnectAttempts: z.number(),
  lastError: z.string().optional(),
});
export type ControlTabHealth = z.infer<typeof ControlTabHealthSchema>;

// Scheduled Job
export const ScheduledJobSchema = z.object({
  id: z.string(),
  name: z.string(),
  schedule: z.string(), // cron expression
  enabled: z.boolean(),
  lastRunAt: z.number().optional(),
  lastStatus: z.enum(['SUCCESS', 'ERROR']).optional(),
  nextRunAt: z.number().optional(),
  lastError: z.string().optional(),
});
export type ScheduledJob = z.infer<typeof ScheduledJobSchema>;

// App Settings
export const AppSettingsSchema = z.object({
  allowAgentOutsideControlTab: z.boolean().default(false),
  killSwitchEnabled: z.boolean().default(false),
  rateLimitPerMinute: z.number().default(60),
  cooldownAfterDenies: z.number().default(30000), // milliseconds
});
export type AppSettings = z.infer<typeof AppSettingsSchema>;
