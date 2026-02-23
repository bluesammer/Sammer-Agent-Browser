import React, { useState, useEffect } from 'react';

interface DomainPolicy {
  id: string;
  domain: string;
  path?: string;
  pathRegex?: string;
  actionTypes?: string[];
  policy: string;
}

export default function PolicyManager() {
  const [policies, setPolicies] = useState<DomainPolicy[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    domain: '',
    path: '',
    pathRegex: '',
    policy: 'ASK_EVERY_TIME',
    useRegex: false,
  });

  useEffect(() => {
    loadPolicies();
  }, []);

  const loadPolicies = async () => {
    const policiesData = await window.electronAPI.getDomainPolicies();
    setPolicies(policiesData);
  };

  const handleAddPolicy = async () => {
    if (!formData.domain) {
      alert('Domain is required');
      return;
    }

    const policy: DomainPolicy = {
      id: crypto.randomUUID(),
      domain: formData.domain,
      path: formData.useRegex ? undefined : formData.path || undefined,
      pathRegex: formData.useRegex ? formData.pathRegex : undefined,
      policy: formData.policy,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await window.electronAPI.addDomainPolicy(policy);
    loadPolicies();
    setShowAddForm(false);
    setFormData({ domain: '', path: '', pathRegex: '', policy: 'ASK_EVERY_TIME', useRegex: false });
  };

  const handleDeletePolicy = async (id: string) => {
    if (confirm('Delete this policy?')) {
      await window.electronAPI.deleteDomainPolicy(id);
      loadPolicies();
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2>Domain Policies</h2>
        <button className="button" onClick={() => setShowAddForm(!showAddForm)}>
          {showAddForm ? 'Cancel' : 'Add Policy'}
        </button>
      </div>

      {showAddForm && (
        <div style={{ background: '#2d2d2d', padding: '16px', borderRadius: '4px', marginBottom: '16px' }}>
          <div className="form-group">
            <label className="form-label">Domain (e.g., example.com or *.example.com)</label>
            <input
              className="input form-input"
              value={formData.domain}
              onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
              placeholder="example.com"
            />
          </div>
          <div className="form-group">
            <label>
              <input
                type="checkbox"
                className="checkbox"
                checked={formData.useRegex}
                onChange={(e) => setFormData({ ...formData, useRegex: e.target.checked })}
              />
              Use regex for path
            </label>
          </div>
          {formData.useRegex ? (
            <div className="form-group">
              <label className="form-label">Path Regex</label>
              <input
                className="input form-input"
                value={formData.pathRegex}
                onChange={(e) => setFormData({ ...formData, pathRegex: e.target.value })}
                placeholder="/api/.*"
              />
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label">Path (optional)</label>
              <input
                className="input form-input"
                value={formData.path}
                onChange={(e) => setFormData({ ...formData, path: e.target.value })}
                placeholder="/api"
              />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Policy</label>
            <select
              className="select form-input"
              value={formData.policy}
              onChange={(e) => setFormData({ ...formData, policy: e.target.value })}
            >
              <option value="ALLOW_AGENT">Allow Agent</option>
              <option value="BLOCK_AGENT">Block Agent</option>
              <option value="ASK_EVERY_TIME">Ask Every Time</option>
            </select>
          </div>
          {formData.domain.includes('*') && (
            <div style={{ padding: '8px', background: '#ff9800', color: '#000', borderRadius: '4px', marginBottom: '8px' }}>
              Warning: Wildcard domain detected. Please confirm this is intentional.
            </div>
          )}
          <button className="button" onClick={handleAddPolicy}>
            Add Policy
          </button>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {policies.map((policy) => (
          <div
            key={policy.id}
            style={{
              padding: '12px',
              background: '#2d2d2d',
              border: '1px solid #3e3e42',
              borderRadius: '4px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontWeight: '600' }}>{policy.domain}</div>
              {policy.path && <div style={{ fontSize: '12px', color: '#999' }}>Path: {policy.path}</div>}
              {policy.pathRegex && <div style={{ fontSize: '12px', color: '#999' }}>Regex: {policy.pathRegex}</div>}
              <div style={{ fontSize: '12px', color: '#999', marginTop: '4px' }}>Policy: {policy.policy}</div>
            </div>
            <button className="button button-danger" onClick={() => handleDeletePolicy(policy.id)}>
              Delete
            </button>
          </div>
        ))}
        {policies.length === 0 && <div style={{ color: '#999' }}>No policies configured</div>}
      </div>
    </div>
  );
}
