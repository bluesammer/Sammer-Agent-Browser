# Sammer Agent Browser Architecture

## Overview
A Windows desktop application built with Electron that provides controlled browser automation with strict security policies. The agent operates primarily within a designated Control Tab (default: OpenClaw Web UI) with comprehensive policy enforcement and audit logging.

## Core Components

### 1. Main Process (Electron)
- **Window Management**: Creates and manages browser windows with tabs
- **Session Isolation**: Separate Electron sessions for human and agent partitions
- **Policy Engine**: Evaluates actions against policies before execution
- **Logging Service**: Tamper-evident hash chain logging to SQLite
- **Job Scheduler**: Runs scheduled maintenance jobs (log export, verification, cleanup)
- **IPC Bridge**: Secure communication between renderer and main process

### 2. Renderer Process (React UI)
- **Tab Manager**: List, create, close tabs; set Control Tab; view health status
- **Policy Manager**: Configure per-domain and per-action policies
- **Audit Timeline**: View and filter audit logs
- **Approval Modal**: Review and approve/deny agent actions
- **Control Tab Status Bar**: Display connection health, heartbeat, reconnect status
- **Command Bridge**: Simple command interface for OpenClaw actions

### 3. Security Layer
- **Policy Engine**: Default deny with explicit allow rules
- **URL Normalization**: Consistent URL matching and validation
- **Hash Chain**: Tamper-evident log entries with cryptographic integrity
- **Kill Switch**: Instant freeze of all agent actions
- **Rate Limiting**: Prevent abuse with per-minute action caps
- **Session Isolation**: No cookie/data sharing between partitions

### 4. Agent Action System
- **CDP/Playwright Integration**: Execute actions within Control Tab
- **Action Types**: click, type, navigate, submit, download, upload, clipboard, storage
- **Enforcement Middleware**: Intercepts all actions for policy check
- **Approval Flow**: Single-use tokens bound to specific actions

## Data Flow

1. **User Action** → Tab Manager UI
2. **Agent Action Request** → Policy Engine (evaluate)
3. **Policy Decision** → Approval Modal (if needed) or Direct Execution
4. **Action Execution** → CDP/Playwright in Control Tab
5. **Result** → Logged to SQLite with hash chain
6. **UI Update** → Audit Timeline, Status Bar

## Security Boundaries

- **IPC**: Strict allowlist, contextIsolation=true, nodeIntegration=false, sandbox=true
- **Sessions**: Separate partitions prevent data leakage
- **Permissions**: Denied by default, explicit allow per domain
- **Logs**: Hash chain prevents tampering
- **Approvals**: Single-use tokens prevent replay attacks

## Technology Stack

- **Electron**: Desktop framework
- **React**: UI framework
- **TypeScript**: Type safety
- **Zod**: Schema validation
- **SQLite**: Log storage
- **Playwright/CDP**: Browser automation
- **Vitest**: Unit testing
- **electron-builder**: Windows installer
