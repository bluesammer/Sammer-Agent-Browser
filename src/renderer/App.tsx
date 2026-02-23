import React, { useState, useEffect } from 'react';
import TabManager from './components/TabManager';
import PolicyManager from './components/PolicyManager';
import AuditTimeline from './components/AuditTimeline';
import ControlTabStatusBar from './components/ControlTabStatusBar';
import ApprovalModal from './components/ApprovalModal';
import KillSwitch from './components/KillSwitch';
import CommandBridge from './components/CommandBridge';

type SidebarTab = 'tabs' | 'policies' | 'audit';

function App() {
  const [activeSidebarTab, setActiveSidebarTab] = useState<SidebarTab>('tabs');
  const [approvalRequest, setApprovalRequest] = useState<any>(null);
  const [controlTabId, setControlTabId] = useState<string | null>(null);

  useEffect(() => {
    // Check for control tab
    window.electronAPI.getTabs().then((tabs) => {
      const controlTab = tabs.find((t: any) => t.isControlTab);
      if (controlTab) {
        setControlTabId(controlTab.id);
      }
    });
  }, []);

  const handleActionRequest = (request: any) => {
    setApprovalRequest(request);
  };

  const handleApprovalResponse = async (response: any) => {
    if (approvalRequest) {
      await window.electronAPI.executeAction(approvalRequest, response.decision !== 'DENY');
      setApprovalRequest(null);
    }
  };

  return (
    <div className="app-container">
      {controlTabId && <ControlTabStatusBar tabId={controlTabId} />}
      <TabManager
        onActionRequest={handleActionRequest}
        onControlTabChange={setControlTabId}
      />
      <div className="content-area">
        <div className="sidebar">
          <div className="sidebar-tabs">
            <button
              className={`sidebar-tab ${activeSidebarTab === 'tabs' ? 'active' : ''}`}
              onClick={() => setActiveSidebarTab('tabs')}
            >
              Tabs
            </button>
            <button
              className={`sidebar-tab ${activeSidebarTab === 'policies' ? 'active' : ''}`}
              onClick={() => setActiveSidebarTab('policies')}
            >
              Policies
            </button>
            <button
              className={`sidebar-tab ${activeSidebarTab === 'audit' ? 'active' : ''}`}
              onClick={() => setActiveSidebarTab('audit')}
            >
              Audit
            </button>
          </div>
          <div className="sidebar-content">
            {activeSidebarTab === 'tabs' && <TabManager />}
            {activeSidebarTab === 'policies' && <PolicyManager />}
            {activeSidebarTab === 'audit' && <AuditTimeline />}
          </div>
        </div>
        <div className="main-content">
          <h1>Sammer Agent Browser, built for OpenClaw</h1>
          <p>Select a tab from the sidebar to manage.</p>
        </div>
      </div>
      {approvalRequest && (
        <ApprovalModal
          request={approvalRequest}
          onResponse={handleApprovalResponse}
          onClose={() => setApprovalRequest(null)}
        />
      )}
      <KillSwitch />
      <CommandBridge onActionRequest={handleActionRequest} />
      <footer className="app-footer">
        Built by Eric Sammer
      </footer>
    </div>
  );
}

export default App;
