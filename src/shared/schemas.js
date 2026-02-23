"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppSettingsSchema = exports.ScheduledJobSchema = exports.ControlTabHealthSchema = exports.LogEntrySchema = exports.ApprovalTokenSchema = exports.ApprovalResponseSchema = exports.ApprovalRequestSchema = exports.PolicyDecisionSchema = exports.AgentActionRequestSchema = exports.NormalizedUrlSchema = exports.DomainPolicySchema = exports.TabPolicySchema = exports.SENSITIVE_ACTIONS = exports.ActionTypeSchema = exports.PolicyTypeSchema = void 0;
const zod_1 = require("zod");
// Policy Types
exports.PolicyTypeSchema = zod_1.z.enum(['ALLOW_AGENT', 'BLOCK_AGENT', 'ASK_EVERY_TIME']);
// Action Types
exports.ActionTypeSchema = zod_1.z.enum([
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
// Sensitive Actions (always prompt unless persistent allow exists)
exports.SENSITIVE_ACTIONS = [
    'submit',
    'upload',
    'open_new_tab',
    'clipboard_read',
    'clipboard_write',
    'storage_access',
];
// Tab Policy
exports.TabPolicySchema = zod_1.z.object({
    tabId: zod_1.z.string(),
    policy: exports.PolicyTypeSchema,
    isControlTab: zod_1.z.boolean(),
});
// Domain Policy
exports.DomainPolicySchema = zod_1.z.object({
    id: zod_1.z.string(),
    domain: zod_1.z.string(),
    path: zod_1.z.string().optional(),
    pathRegex: zod_1.z.string().optional(),
    actionTypes: zod_1.z.array(exports.ActionTypeSchema).optional(),
    policy: exports.PolicyTypeSchema,
    createdAt: zod_1.z.number(),
    updatedAt: zod_1.z.number(),
});
// Normalized URL
exports.NormalizedUrlSchema = zod_1.z.object({
    scheme: zod_1.z.string(),
    host: zod_1.z.string(),
    port: zod_1.z.number().optional(),
    path: zod_1.z.string(),
    query: zod_1.z.string().optional(),
    // Fragment is stripped during normalization
});
// Agent Action Request
exports.AgentActionRequestSchema = zod_1.z.object({
    id: zod_1.z.string(),
    actionType: exports.ActionTypeSchema,
    tabId: zod_1.z.string(),
    url: zod_1.z.string(),
    normalizedUrl: exports.NormalizedUrlSchema,
    elementSelector: zod_1.z.string().optional(),
    elementText: zod_1.z.string().optional(),
    elementFingerprint: zod_1.z.string().optional(),
    value: zod_1.z.string().optional(),
    timestamp: zod_1.z.number(),
});
// Policy Decision
exports.PolicyDecisionSchema = zod_1.z.enum(['ALLOW', 'DENY', 'PROMPT']);
// Approval Request
exports.ApprovalRequestSchema = zod_1.z.object({
    actionId: zod_1.z.string(),
    actionType: exports.ActionTypeSchema,
    tabId: zod_1.z.string(),
    url: zod_1.z.string(),
    normalizedUrl: exports.NormalizedUrlSchema,
    elementDetails: zod_1.z.string().optional(),
    riskLevel: zod_1.z.enum(['low', 'medium', 'high']),
    requiresReason: zod_1.z.boolean(),
});
// Approval Response
exports.ApprovalResponseSchema = zod_1.z.object({
    actionId: zod_1.z.string(),
    decision: zod_1.z.enum(['APPROVE_ONCE', 'APPROVE_TAB', 'APPROVE_PERSISTENT', 'DENY']),
    reason: zod_1.z.string().optional(),
    approverIdentity: zod_1.z.string(),
    timestamp: zod_1.z.number(),
});
// Approval Token (single-use, bound to action)
exports.ApprovalTokenSchema = zod_1.z.object({
    token: zod_1.z.string(),
    actionId: zod_1.z.string(),
    tabId: zod_1.z.string(),
    actionType: exports.ActionTypeSchema,
    normalizedUrl: exports.NormalizedUrlSchema,
    elementFingerprint: zod_1.z.string().optional(),
    expiresAt: zod_1.z.number(),
    used: zod_1.z.boolean(),
});
// Log Entry
exports.LogEntrySchema = zod_1.z.object({
    id: zod_1.z.string(),
    timestamp: zod_1.z.number(),
    actionId: zod_1.z.string(),
    actionType: exports.ActionTypeSchema,
    tabId: zod_1.z.string(),
    url: zod_1.z.string(),
    normalizedUrl: exports.NormalizedUrlSchema,
    elementSelector: zod_1.z.string().optional(),
    decision: exports.PolicyDecisionSchema,
    approverIdentity: zod_1.z.string().optional(),
    approvalReason: zod_1.z.string().optional(),
    result: zod_1.z.enum(['SUCCESS', 'DENIED', 'ERROR', 'CANCELLED']),
    error: zod_1.z.string().optional(),
    prevHash: zod_1.z.string().optional(),
    entryHash: zod_1.z.string(),
});
// Control Tab Health Status
exports.ControlTabHealthSchema = zod_1.z.object({
    tabId: zod_1.z.string(),
    status: zod_1.z.enum(['CONNECTED', 'DISCONNECTED', 'RECONNECTING']),
    lastHeartbeat: zod_1.z.number().optional(),
    reconnectAttempts: zod_1.z.number(),
    lastError: zod_1.z.string().optional(),
});
// Scheduled Job
exports.ScheduledJobSchema = zod_1.z.object({
    id: zod_1.z.string(),
    name: zod_1.z.string(),
    schedule: zod_1.z.string(), // cron expression
    enabled: zod_1.z.boolean(),
    lastRunAt: zod_1.z.number().optional(),
    lastStatus: zod_1.z.enum(['SUCCESS', 'ERROR']).optional(),
    nextRunAt: zod_1.z.number().optional(),
    lastError: zod_1.z.string().optional(),
});
// App Settings
exports.AppSettingsSchema = zod_1.z.object({
    allowAgentOutsideControlTab: zod_1.z.boolean().default(false),
    killSwitchEnabled: zod_1.z.boolean().default(false),
    rateLimitPerMinute: zod_1.z.number().default(60),
    cooldownAfterDenies: zod_1.z.number().default(30000), // milliseconds
});
