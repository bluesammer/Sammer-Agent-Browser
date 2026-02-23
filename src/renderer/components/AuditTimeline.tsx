import React, { useState, useEffect } from 'react';

interface LogEntry {
  id: string;
  timestamp: number;
  actionType: string;
  tabId: string;
  url: string;
  decision: string;
  result: string;
  approverIdentity?: string;
  entryHash: string;
}

export default function AuditTimeline() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filters, setFilters] = useState({
    tabId: '',
    actionType: '',
    decision: '',
  });
  const [verificationResult, setVerificationResult] = useState<any>(null);

  useEffect(() => {
    loadLogs();
    const interval = setInterval(loadLogs, 5000);
    return () => clearInterval(interval);
  }, [filters]);

  const loadLogs = async () => {
    const logsData = await window.electronAPI.getAuditLogs({
      ...filters,
      limit: 100,
    });
    setLogs(logsData);
  };

  const handleVerifyLogs = async () => {
    const result = await window.electronAPI.verifyLogs();
    setVerificationResult(result);
  };

  const handleExportLogs = async (format: 'jsonl' | 'csv') => {
    const data = await window.electronAPI.exportLogs(format);
    const blob = new Blob([data], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${Date.now()}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2>Audit Timeline</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="button" onClick={handleVerifyLogs}>
            Verify Logs
          </button>
          <button className="button" onClick={() => handleExportLogs('jsonl')}>
            Export JSONL
          </button>
          <button className="button" onClick={() => handleExportLogs('csv')}>
            Export CSV
          </button>
        </div>
      </div>

      {verificationResult && (
        <div
          style={{
            padding: '12px',
            background: verificationResult.valid ? '#4caf50' : '#f44336',
            color: '#fff',
            borderRadius: '4px',
            marginBottom: '16px',
          }}
        >
          {verificationResult.valid ? (
            <div>✓ Hash chain verification passed</div>
          ) : (
            <div>
              ✗ Hash chain verification failed
              {verificationResult.errors.map((err: string, i: number) => (
                <div key={i} style={{ fontSize: '12px', marginTop: '4px' }}>
                  {err}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <input
          className="input"
          placeholder="Filter by Tab ID"
          value={filters.tabId}
          onChange={(e) => setFilters({ ...filters, tabId: e.target.value })}
        />
        <select
          className="select"
          value={filters.actionType}
          onChange={(e) => setFilters({ ...filters, actionType: e.target.value })}
        >
          <option value="">All Actions</option>
          <option value="click">Click</option>
          <option value="type">Type</option>
          <option value="navigate">Navigate</option>
          <option value="submit">Submit</option>
        </select>
        <select
          className="select"
          value={filters.decision}
          onChange={(e) => setFilters({ ...filters, decision: e.target.value })}
        >
          <option value="">All Decisions</option>
          <option value="ALLOW">Allow</option>
          <option value="DENY">Deny</option>
          <option value="PROMPT">Prompt</option>
        </select>
      </div>

      <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Action</th>
              <th>Tab</th>
              <th>URL</th>
              <th>Decision</th>
              <th>Result</th>
              <th>Approver</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td>{new Date(log.timestamp).toLocaleTimeString()}</td>
                <td>{log.actionType}</td>
                <td>{log.tabId.substring(0, 8)}...</td>
                <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {log.url}
                </td>
                <td>{log.decision}</td>
                <td>{log.result}</td>
                <td>{log.approverIdentity || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {logs.length === 0 && <div style={{ color: '#999', marginTop: '16px' }}>No logs found</div>}
      </div>
    </div>
  );
}
