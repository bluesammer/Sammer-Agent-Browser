import React, { useState } from 'react';

// URL normalization helper (simplified for renderer)
function normalizeUrl(url: string): { scheme: string; host: string; port?: number; path: string; query?: string } {
  try {
    const urlObj = new URL(url);
    return {
      scheme: urlObj.protocol.replace(':', '').toLowerCase(),
      host: urlObj.hostname.toLowerCase(),
      port: urlObj.port ? parseInt(urlObj.port, 10) : undefined,
      path: urlObj.pathname,
      query: urlObj.search ? urlObj.search.substring(1) : undefined,
    };
  } catch {
    throw new Error(`Invalid URL: ${url}`);
  }
}

interface CommandBridgeProps {
  onActionRequest: (request: any) => void;
}

export default function CommandBridge({ onActionRequest }: CommandBridgeProps) {
  const [command, setCommand] = useState('');
  const [showInput, setShowInput] = useState(false);

  const parseCommand = (cmd: string): any | null => {
    const trimmed = cmd.trim();
    
    // Navigation command: go <url>
    if (trimmed.startsWith('go ')) {
      const url = trimmed.substring(3).trim();
      try {
        const normalized = normalizeUrl(url);
        return {
          id: crypto.randomUUID(),
          actionType: 'navigate',
          tabId: 'current', // In real implementation, get current tab
          url,
          normalizedUrl: normalized,
          timestamp: Date.now(),
        };
      } catch {
        return null;
      }
    }

    // Click command: click text="..." or click css="#selector"
    if (trimmed.startsWith('click ')) {
      const rest = trimmed.substring(6).trim();
      let selector = '';
      let elementText = '';
      
      if (rest.startsWith('text=')) {
        elementText = rest.substring(5).replace(/^["']|["']$/g, '');
      } else if (rest.startsWith('css=')) {
        selector = rest.substring(4);
      } else {
        selector = rest; // Assume CSS selector
      }

      // In real implementation, get current tab URL from Electron
      const currentUrl = 'about:blank'; // Placeholder
      return {
        id: crypto.randomUUID(),
        actionType: 'click',
        tabId: 'current',
        url: currentUrl,
        normalizedUrl: normalizeUrl(currentUrl),
        elementSelector: selector || undefined,
        elementText: elementText || undefined,
        timestamp: Date.now(),
      };
    }

    // Type command: type css="#selector" value="..."
    if (trimmed.startsWith('type ')) {
      const rest = trimmed.substring(5).trim();
      const parts = rest.split(' ');
      let selector = '';
      let value = '';

      for (const part of parts) {
        if (part.startsWith('css=')) {
          selector = part.substring(4);
        } else if (part.startsWith('value=')) {
          value = part.substring(6).replace(/^["']|["']$/g, '');
        }
      }

      // In real implementation, get current tab URL from Electron
      const currentUrl = 'about:blank'; // Placeholder
      return {
        id: crypto.randomUUID(),
        actionType: 'type',
        tabId: 'current',
        url: currentUrl,
        normalizedUrl: normalizeUrl(currentUrl),
        elementSelector: selector,
        value,
        timestamp: Date.now(),
      };
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) {
      return;
    }

    const actionRequest = parseCommand(command);
    if (actionRequest) {
      // Evaluate action
      const decision = await window.electronAPI.evaluateAction(actionRequest);
      
      if (decision === 'DENY') {
        alert('Action denied by policy');
      } else if (decision === 'PROMPT') {
        onActionRequest({
          ...actionRequest,
          riskLevel: 'medium',
          requiresReason: false,
        });
      } else {
        // Auto-approve and execute
        await window.electronAPI.executeAction(actionRequest, true);
      }
      
      setCommand('');
      setShowInput(false);
    } else {
      alert('Invalid command format');
    }
  };

  if (!showInput) {
    return (
      <div className="command-bridge">
        <button className="button" onClick={() => setShowInput(true)}>
          Command Bridge
        </button>
      </div>
    );
  }

  return (
    <div className="command-bridge">
      <form onSubmit={handleSubmit}>
        <input
          className="command-input"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder='Commands: go https://example.com | click css="#btn" | type css="#input" value="text"'
          autoFocus
          onBlur={() => setTimeout(() => setShowInput(false), 200)}
        />
      </form>
    </div>
  );
}
