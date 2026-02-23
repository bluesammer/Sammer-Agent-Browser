# Sammer Agent Browser, built for OpenClaw

A Windows desktop application built with Electron that provides controlled browser automation with strict security policies. The agent operates primarily within a designated Control Tab (default: OpenClaw Web UI) with comprehensive policy enforcement and audit logging.

## Features

- **Control Tab**: Designate a tab as the Control Tab with health monitoring and auto-reconnect
- **Policy Enforcement**: Per-tab and per-domain policies (ALLOW_AGENT, BLOCK_AGENT, ASK_EVERY_TIME)
- **Default Deny Security**: All agent actions denied by default unless explicitly allowed
- **Kill Switch**: Instant freeze of all agent actions
- **Tamper-Evident Logging**: Hash chain integrity for audit logs
- **Session Isolation**: Separate Electron sessions for human and agent partitions
- **Rate Limiting**: Prevent abuse with per-minute action caps
- **Approval System**: Single-use tokens bound to specific actions

## Prerequisites

- Node.js 18+ and npm
- Windows 11 x64 (primary target)

## Installation

```bash
npm install
```

## Development

Run the app in development mode:

```bash
npm run dev
```

This will:
- Start the Electron main process with TypeScript compilation
- Start the Vite dev server for the React renderer
- Open the app window

## Building

Build the application:

```bash
npm run build
```

This compiles TypeScript for both main and renderer processes.

## Distribution

Create a Windows installer:

```bash
npm run dist
```

This will:
1. Build the application
2. Package it using electron-builder
3. Create `dist/Sammer Agent Browser Setup.exe` (NSIS installer)

The installer will be located at: `dist/Sammer Agent Browser Setup.exe`

## Testing

Run unit tests:

```bash
npm test
```

Run tests with coverage:

```bash
npm run test:coverage
```

## Project Structure

```
├── src/
│   ├── main/              # Electron main process
│   │   ├── index.ts       # Main entry point
│   │   ├── preload.ts     # Preload script (IPC bridge)
│   │   └── database.ts    # SQLite database service
│   ├── renderer/          # React UI
│   │   ├── components/    # React components
│   │   ├── App.tsx        # Main app component
│   │   └── main.tsx       # React entry point
│   └── shared/            # Shared code (schemas, utilities)
│       ├── schemas.ts     # Zod schemas
│       ├── url-normalize.ts
│       ├── policy-engine.ts
│       └── hash-chain.ts
├── dist/                  # Build output
└── package.json
```

## Security Features

- **Default Deny**: All agent actions denied unless explicitly allowed
- **Kill Switch**: Instant freeze of all actions
- **Hash Chain Logging**: Tamper-evident audit trail
- **Session Isolation**: No data sharing between partitions
- **Rate Limiting**: Per-minute action caps
- **Permission Hardening**: Deny camera, mic, geolocation, etc. by default
- **IPC Security**: contextIsolation, nodeIntegration=false, sandbox=true

## Usage

1. **Set Control Tab**: Open a tab and click "Set as Control Tab" (default use case: OpenClaw Web UI)
2. **Configure Policies**: Add domain policies in the Policies tab
3. **Monitor Health**: Control Tab status bar shows connection health
4. **Use Command Bridge**: Type commands like `go https://example.com` or `click css="#btn"`
5. **Review Audit Logs**: Check the Audit tab for all actions and decisions
6. **Kill Switch**: Click the kill switch button to instantly stop all agent actions

## Command Bridge Syntax

- `go <url>` - Navigate to URL
- `click css="#selector"` - Click element by CSS selector
- `click text="Button Text"` - Click element by text
- `type css="#input" value="text"` - Type into input field

## License

MIT
