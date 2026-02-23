# Threat Model

## Security Objectives
1. Prevent unauthorized agent actions outside Control Tab
2. Maintain tamper-evident audit trail
3. Protect user data from agent access
4. Prevent replay attacks on approvals
5. Ensure Control Tab stability and recovery

## Threat Actors

### T1: Malicious Agent Actions
- **Risk**: Agent executes unauthorized actions
- **Mitigation**: Default deny policy, kill switch, per-action checks
- **Detection**: Audit logs, policy violations

### T2: Tab Confusion Attack
- **Risk**: Agent acts in wrong tab
- **Mitigation**: Explicit Control Tab designation, scope enforcement
- **Detection**: Tab ID validation, policy checks

### T3: Log Tampering
- **Risk**: Attacker modifies audit logs
- **Mitigation**: Hash chain integrity, cryptographic verification
- **Detection**: Verify Logs command checks hash chain

### T4: Replay Attack
- **Risk**: Reuse approval tokens
- **Mitigation**: Single-use tokens, time-bound, action-bound
- **Detection**: Token validation, expiration checks

### T5: Session Leakage
- **Risk**: Agent accesses human browsing data
- **Mitigation**: Separate Electron sessions, no shared cookies
- **Detection**: Session partition validation

### T6: Rate Limit Bypass
- **Risk**: Agent floods system with actions
- **Mitigation**: Per-minute caps, cooldown after denies
- **Detection**: Rate limit logging, throttling alerts

### T7: Control Tab Disconnection
- **Risk**: OpenClaw connection lost, automation fails
- **Mitigation**: Auto-reconnect with backoff, health monitoring
- **Detection**: Heartbeat monitoring, status bar alerts

### T8: Permission Escalation
- **Risk**: Agent gains unauthorized permissions
- **Mitigation**: Default deny permissions, explicit allow rules
- **Detection**: Permission request logging

### T9: URL Bypass via Normalization
- **Risk**: Attacker crafts URLs that bypass allowlist
- **Mitigation**: Consistent normalization, safe regex, wildcard warnings
- **Detection**: URL validation, policy matching

### T10: IPC Injection
- **Risk**: Renderer process injects malicious IPC
- **Mitigation**: Strict IPC allowlist, contextIsolation, sandbox
- **Detection**: IPC validation, error logging

## Security Checklist

### Default Deny
- [x] All agent actions denied by default
- [x] Kill switch stops all actions instantly
- [x] Policy engine enforces before execution

### Policy Enforcement
- [x] Per-tab policy (ALLOW_AGENT, BLOCK_AGENT, ASK_EVERY_TIME)
- [x] Per-domain policy with path matching
- [x] Per-action type policy
- [x] Control Tab scope enforcement

### URL Security
- [x] URL normalization (scheme, host, port, path)
- [x] Fragment stripping
- [x] Safe decode/re-encode
- [x] Wildcard warning flow

### Session Isolation
- [x] Separate Electron partitions
- [x] No shared cookies
- [x] No shared storage

### Logging Security
- [x] Hash chain per entry
- [x] Includes timestamp, action, URL, decision, approver, result
- [x] Verify Logs command
- [x] SQLite + JSONL export

### IPC Security
- [x] contextIsolation: true
- [x] nodeIntegration: false
- [x] sandbox: true
- [x] Strict preload bridge
- [x] Allowlisted IPC only

### Permission Hardening
- [x] Deny camera, mic, geolocation, notifications, midi, bluetooth, clipboard by default
- [x] Explicit allow per domain

### Rate Limiting
- [x] Actions per minute cap
- [x] Cooldown after denies
- [x] Throttling logs

### Approval Security
- [x] Single-use tokens
- [x] Bound to tabId, action type, URL, element fingerprint, time window
- [x] Sensitive actions always prompt

### Secrets Handling
- [x] No secrets in source
- [x] OS keychain for storage if needed

### Control Tab Stability
- [x] Keep-alive mode
- [x] Auto-reload on crash with backoff
- [x] WebSocket monitoring
- [x] Health status display
- [x] Manual reconnect button
