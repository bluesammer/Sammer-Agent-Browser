import React, { useState, useEffect } from 'react';

interface Tab {
  id: string;
  title: string;
  url: string;
  policy: string;
  isControlTab: boolean;
}

interface TabManagerProps {
  onActionRequest?: (request: any) => void;
  onControlTabChange?: (tabId: string | null) => void;
}

export default function TabManager({ onActionRequest, onControlTabChange }: TabManagerProps) {
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [selectedTabId, setSelectedTabId] = useState<string | null>(null);

  useEffect(() => {
    loadTabs();
    const interval = setInterval(loadTabs, 2000);
    return () => clearInterval(interval);
  }, []);

  const loadTabs = async () => {
    const tabsData = await window.electronAPI.getTabs();
    setTabs(tabsData);
    const controlTab = tabsData.find((t: Tab) => t.isControlTab);
    if (controlTab && onControlTabChange) {
      onControlTabChange(controlTab.id);
    }
  };

  const handleSetPolicy = async (tabId: string, policy: string) => {
    await window.electronAPI.setTabPolicy(tabId, policy);
    loadTabs();
  };

  const handleSetControlTab = async (tabId: string) => {
    await window.electronAPI.setControlTab(tabId);
    loadTabs();
    if (onControlTabChange) {
      onControlTabChange(tabId);
    }
  };

  const selectedTab = tabs.find((t) => t.id === selectedTabId);

  return (
    <div>
      <h2>Tab Manager</h2>
      <div style={{ marginBottom: '16px' }}>
        <button className="button" onClick={() => loadTabs()}>
          Refresh
        </button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {tabs.map((tab) => (
          <div
            key={tab.id}
            style={{
              padding: '12px',
              background: selectedTabId === tab.id ? '#2d2d2d' : '#252526',
              border: '1px solid #3e3e42',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
            onClick={() => setSelectedTabId(tab.id)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: '600' }}>
                  {tab.title}
                  {tab.isControlTab && (
                    <span className="tab-control-indicator" style={{ marginLeft: '8px' }}>
                      [CONTROL]
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '12px', color: '#999', marginTop: '4px' }}>
                  {tab.url}
                </div>
              </div>
            </div>
            {selectedTabId === tab.id && (
              <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="form-group">
                  <label className="form-label">Policy</label>
                  <select
                    className="select"
                    value={tab.policy}
                    onChange={(e) => handleSetPolicy(tab.id, e.target.value)}
                  >
                    <option value="ALLOW_AGENT">Allow Agent</option>
                    <option value="BLOCK_AGENT">Block Agent</option>
                    <option value="ASK_EVERY_TIME">Ask Every Time</option>
                  </select>
                </div>
                <button
                  className="button"
                  onClick={() => handleSetControlTab(tab.id)}
                  disabled={tab.isControlTab}
                >
                  {tab.isControlTab ? 'Current Control Tab' : 'Set as Control Tab'}
                </button>
              </div>
            )}
          </div>
        ))}
        {tabs.length === 0 && <div style={{ color: '#999' }}>No tabs open</div>}
      </div>
    </div>
  );
}
