/**
 * Main App Component
 * 
 * Layout: Explorer (left) → Editor (center) → Terminal/Output (bottom) → AI Panel (right)
 */

import { useEffect, useState } from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import Sidebar from './components/Sidebar';
import Editor from './components/Editor';
import Terminal from './components/Terminal';
import AIPanel from './components/AIPanel';
import PatchInbox from './components/PatchInbox';
import StatusBar from './components/StatusBar';
import CommandPalette from './components/CommandPalette';
import Settings from './components/Settings';
import ProblemsPanel from './components/ProblemsPanel';
import OutputPanel from './components/OutputPanel';
import { useWorkspaceStore } from './stores/workspace';
import { usePairingStore } from './stores/pairing';

function App() {
  const { workspacePath, openWorkspace } = useWorkspaceStore();
  const { isPaired, startPairing, session } = usePairingStore();
  const [showSettings, setShowSettings] = useState(false);
  const [bottomPanelTab, setBottomPanelTab] = useState<'terminal' | 'problems' | 'output'>('terminal');

  // Listen for settings open event
  useEffect(() => {
    const handleOpenSettings = () => setShowSettings(true);
    window.addEventListener('open-settings', handleOpenSettings);
    return () => window.removeEventListener('open-settings', handleOpenSettings);
  }, []);

  // Open workspace on mount if not already open
  useEffect(() => {
    if (!workspacePath) {
      // Don't auto-open, let user choose
    }
  }, []);

  const handleOpenWorkspace = async () => {
    try {
      const selected = await open({
        directory: true,
        multiple: false,
        title: 'Select Workspace Folder',
      });

      if (selected && typeof selected === 'string') {
        await openWorkspace(selected);
      }
    } catch (error) {
      console.error('Failed to open workspace:', error);
    }
  };

  if (!workspacePath) {
    return (
      <div className="flex items-center justify-center h-screen bg-ide-bg text-ide-text">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Cursor Desktop IDE</h1>
          <button
            onClick={handleOpenWorkspace}
            className="px-4 py-2 bg-ide-accent hover:bg-ide-accent-hover rounded text-white"
          >
            Open Workspace
          </button>
        </div>
      </div>
    );
  }

  // Show settings page
  if (showSettings) {
    return (
      <div className="h-screen bg-ide-bg text-ide-text overflow-hidden">
        <div className="h-full flex flex-col">
          <div className="h-[calc(100%-24px)]">
            <Settings />
          </div>
          <StatusBar />
        </div>
        <button
          onClick={() => setShowSettings(false)}
          className="absolute top-4 right-4 px-4 py-2 bg-ide-accent hover:bg-ide-accent-hover rounded text-white text-sm z-10"
        >
          Close Settings
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-ide-bg text-ide-text overflow-hidden">
      {/* Command Palette */}
      <CommandPalette />
      
      <div className="flex flex-1 overflow-hidden">

      {/* Left Sidebar: Navigation with Explorer/Search/Git/Extensions */}
      <div className="w-64 bg-ide-sidebar border-r border-ide-border flex flex-col">
        <Sidebar />
      </div>

      {/* Center: Editor with Tabs */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1">
          <Editor />
        </div>
        
        {/* Bottom: Terminal/Output/Problems */}
        <div className="h-48 border-t border-ide-border flex flex-col">
          {/* Bottom Panel Tabs */}
          <div className="flex items-center border-b border-ide-border bg-ide-sidebar">
            <button
              onClick={() => setBottomPanelTab('terminal')}
              className={`px-4 py-2 text-sm ${
                bottomPanelTab === 'terminal'
                  ? 'bg-ide-sidebar border-b-2 border-ide-accent'
                  : 'text-ide-text-dim hover:text-ide-text'
              }`}
            >
              Terminal
            </button>
            <button
              onClick={() => setBottomPanelTab('problems')}
              className={`px-4 py-2 text-sm ${
                bottomPanelTab === 'problems'
                  ? 'bg-ide-sidebar border-b-2 border-ide-accent'
                  : 'text-ide-text-dim hover:text-ide-text'
              }`}
            >
              Problems
            </button>
            <button
              onClick={() => setBottomPanelTab('output')}
              className={`px-4 py-2 text-sm ${
                bottomPanelTab === 'output'
                  ? 'bg-ide-sidebar border-b-2 border-ide-accent'
                  : 'text-ide-text-dim hover:text-ide-text'
              }`}
            >
              Output
            </button>
          </div>
          {/* Bottom Panel Content */}
          <div className="flex-1 overflow-hidden">
            {bottomPanelTab === 'terminal' && <Terminal />}
            {bottomPanelTab === 'problems' && <ProblemsPanel />}
            {bottomPanelTab === 'output' && <OutputPanel onClear={() => {}} />}
          </div>
        </div>
      </div>

      {/* Right Sidebar: AI Panel & Patch Inbox */}
      <div className="w-80 bg-ide-sidebar border-l border-ide-border flex flex-col">
        <div className="flex-1 overflow-hidden">
          <AIPanel />
        </div>
        
        {/* Pairing Status */}
        {!isPaired && (
          <div className="p-4 border-t border-ide-border">
            {session ? (
              <div className="text-sm">
                <p className="mb-2">Pairing Code:</p>
                <p className="text-2xl font-mono font-bold text-ide-accent">{session.code}</p>
                <p className="text-xs text-ide-text-dim mt-2">
                  Enter this code on your mobile device
                </p>
              </div>
            ) : (
              <button
                onClick={startPairing}
                className="w-full px-4 py-2 bg-ide-accent hover:bg-ide-accent-hover rounded text-white text-sm"
              >
                Start Pairing
              </button>
            )}
          </div>
        )}

        {/* Patch Inbox */}
        <div className="h-64 border-t border-ide-border overflow-hidden">
          <PatchInbox />
        </div>
      </div>
      </div>
      
      {/* Status Bar - Fixed at bottom */}
      <StatusBar />
    </div>
  );
}

export default App;
