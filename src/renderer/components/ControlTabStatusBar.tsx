import React, { useState, useEffect } from 'react';

interface ControlTabHealth {
  tabId: string;
  status: 'CONNECTED' | 'DISCONNECTED' | 'RECONNECTING';
  lastHeartbeat?: number;
  reconnectAttempts: number;
  lastError?: string;
}

interface ControlTabStatusBarProps {
  tabId: string;
}

export default function ControlTabStatusBar({ tabId }: ControlTabStatusBarProps) {
  const [health, setHealth] = useState<ControlTabHealth | null>(null);

  useEffect(() => {
    loadHealth();
    const interval = setInterval(loadHealth, 2000);
    return () => clearInterval(interval);
  }, [tabId]);

  const loadHealth = async () => {
    const healthData = await window.electronAPI.getControlTabHealth();
    setHealth(healthData);
  };

  const handleReconnect = async () => {
    // In real implementation, trigger reconnect logic
    console.log('Reconnect requested for tab:', tabId);
  };

  if (!health) {
    return null;
  }

  const statusClass = `status-indicator status-${health.status.toLowerCase()}`;
  const statusText = health.status.charAt(0) + health.status.slice(1).toLowerCase();

  return (
    <div className="control-tab-status-bar">
      <span className={statusClass}></span>
      <span style={{ fontWeight: '600' }}>Control Tab Status: {statusText}</span>
      {health.lastHeartbeat && (
        <span style={{ color: '#999' }}>
          Last heartbeat: {new Date(health.lastHeartbeat).toLocaleTimeString()}
        </span>
      )}
      {health.reconnectAttempts > 0 && (
        <span style={{ color: '#ff9800' }}>Reconnect attempts: {health.reconnectAttempts}</span>
      )}
      {health.lastError && (
        <span style={{ color: '#f44336' }}>Error: {health.lastError}</span>
      )}
      <button className="button" onClick={handleReconnect} style={{ marginLeft: 'auto' }}>
        Reconnect Now
      </button>
    </div>
  );
}
