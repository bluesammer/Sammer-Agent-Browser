import React, { useState } from 'react';

interface ApprovalRequest {
  actionId: string;
  actionType: string;
  tabId: string;
  url: string;
  elementDetails?: string;
  riskLevel: 'low' | 'medium' | 'high';
  requiresReason: boolean;
}

interface ApprovalModalProps {
  request: ApprovalRequest;
  onResponse: (response: {
    decision: 'APPROVE_ONCE' | 'APPROVE_TAB' | 'APPROVE_PERSISTENT' | 'DENY';
    reason?: string;
  }) => void;
  onClose: () => void;
}

export default function ApprovalModal({ request, onResponse, onClose }: ApprovalModalProps) {
  const [reason, setReason] = useState('');

  const handleApprove = (type: 'APPROVE_ONCE' | 'APPROVE_TAB' | 'APPROVE_PERSISTENT') => {
    if (request.requiresReason && !reason.trim()) {
      alert('Reason is required for this action');
      return;
    }
    onResponse({ decision: type, reason });
  };

  const handleDeny = () => {
    onResponse({ decision: 'DENY' });
  };

  const riskColors = {
    low: '#4caf50',
    medium: '#ff9800',
    high: '#f44336',
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">Action Approval Required</div>
        <div className="modal-body">
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontWeight: '600', marginBottom: '8px' }}>Action Type</div>
            <div>{request.actionType}</div>
          </div>
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontWeight: '600', marginBottom: '8px' }}>URL</div>
            <div style={{ wordBreak: 'break-all' }}>{request.url}</div>
          </div>
          {request.elementDetails && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontWeight: '600', marginBottom: '8px' }}>Element Details</div>
              <div style={{ fontSize: '12px', color: '#999' }}>{request.elementDetails}</div>
            </div>
          )}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontWeight: '600', marginBottom: '8px' }}>Risk Level</div>
            <div
              style={{
                display: 'inline-block',
                padding: '4px 8px',
                borderRadius: '4px',
                background: riskColors[request.riskLevel],
                color: '#fff',
                fontSize: '12px',
              }}
            >
              {request.riskLevel.toUpperCase()}
            </div>
          </div>
          {request.requiresReason && (
            <div className="form-group">
              <label className="form-label">Reason (required)</label>
              <textarea
                className="input form-input"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder="Explain why you're approving this action"
              />
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="button button-danger" onClick={handleDeny}>
            Deny
          </button>
          <button className="button" onClick={() => handleApprove('APPROVE_ONCE')}>
            Approve Once
          </button>
          <button className="button" onClick={() => handleApprove('APPROVE_TAB')}>
            Approve for Tab
          </button>
          <button className="button" onClick={() => handleApprove('APPROVE_PERSISTENT')}>
            Approve Persistent
          </button>
        </div>
      </div>
    </div>
  );
}
