import React, { useState, useEffect } from 'react';

export default function KillSwitch() {
  const [killSwitchEnabled, setKillSwitchEnabled] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const settings = await window.electronAPI.getSettings();
    setKillSwitchEnabled(settings.killSwitchEnabled);
  };

  const handleToggle = async () => {
    const result = await window.electronAPI.toggleKillSwitch();
    setKillSwitchEnabled(result.killSwitchEnabled);
  };

  return (
    <div className="kill-switch">
      <button
        className={`kill-switch-button ${killSwitchEnabled ? 'active' : ''}`}
        onClick={handleToggle}
      >
        {killSwitchEnabled ? 'KILL SWITCH: ON' : 'KILL SWITCH: OFF'}
      </button>
    </div>
  );
}
