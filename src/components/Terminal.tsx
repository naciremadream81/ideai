/**
 * Terminal Component with Multi-Terminal Tabs
 * Embedded terminal pane for running commands with zsh/bash support
 */

import { useState, useEffect, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useWorkspaceStore } from '../stores/workspace';
import { useSettingsStore } from '../stores/settings';

interface TerminalLine {
  id: string;
  type: 'output' | 'error' | 'command';
  content: string;
  timestamp: Date;
}

interface TerminalTab {
  id: string;
  name: string;
  lines: TerminalLine[];
  currentCommand: string;
  commandHistory: string[];
  historyIndex: number;
  cwd: string;
}

export default function Terminal() {
  const { workspacePath } = useWorkspaceStore();
  const terminalShell = useSettingsStore((state: { terminal: { shell?: string } }) => state.terminal.shell || 'zsh');
  const [tabs, setTabs] = useState<TerminalTab[]>([
    {
      id: 'terminal-1',
      name: terminalShell,
      lines: [],
      currentCommand: '',
      commandHistory: [],
      historyIndex: -1,
      cwd: workspacePath || process.cwd(),
    }
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('terminal-1');
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeTab = tabs.find(t => t.id === activeTabId);

  useEffect(() => {
    // Update CWD when workspace changes
    if (workspacePath && activeTab) {
      setTabs(prev => prev.map(t => 
        t.id === activeTabId ? { ...t, cwd: workspacePath } : t
      ));
    }
  }, [workspacePath, activeTabId]);

  useEffect(() => {
    // Scroll to bottom when new lines are added
    if (containerRef.current && activeTab) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [activeTab?.lines]);

  const addLine = (tabId: string, type: TerminalLine['type'], content: string) => {
    setTabs(prev => prev.map(tab => 
      tab.id === tabId
        ? {
            ...tab,
            lines: [
              ...tab.lines,
              {
                id: `line-${Date.now()}-${Math.random()}`,
                type,
                content,
                timestamp: new Date(),
              },
            ],
          }
        : tab
    ));
  };

  const executeCommand = async (command: string, tab: TerminalTab) => {
    if (!command.trim()) return;

    // Add command to history
    const newHistory = [...tab.commandHistory, command];
    setTabs(prev => prev.map(t => 
      t.id === tab.id 
        ? { ...t, commandHistory: newHistory, historyIndex: -1, currentCommand: '' }
        : t
    ));

    // Display command
    addLine(tab.id, 'command', `$ ${command}`);

    try {
      // Parse command
      const parts = command.trim().split(/\s+/);
      const cmd = parts[0];
      const args = parts.slice(1);

      // Handle built-in commands
      if (cmd === 'cd') {
        const newPath = args[0] || workspacePath || process.cwd();
        setTabs(prev => prev.map(t => 
          t.id === tab.id ? { ...t, cwd: newPath } : t
        ));
        return;
      }

      if (cmd === 'clear') {
        setTabs(prev => prev.map(t => 
          t.id === tab.id ? { ...t, lines: [] } : t
        ));
        return;
      }

      // Execute via Tauri
      const output = await invoke<{ stdout: string; stderr: string; exit_code: number }>(
        'run_terminal_cmd',
        {
          command: cmd,
          args,
          cwd: tab.cwd || workspacePath,
        }
      );

      // Display output
      if (output.stdout) {
        addLine(tab.id, 'output', output.stdout);
      }
      if (output.stderr) {
        addLine(tab.id, 'error', output.stderr);
      }
      if (output.exit_code !== 0) {
        addLine(tab.id, 'error', `Process exited with code ${output.exit_code}`);
      }
    } catch (error) {
      addLine(tab.id, 'error', `Error: ${error}`);
    }
  };

  const createNewTerminal = () => {
    const newTab: TerminalTab = {
      id: `terminal-${Date.now()}`,
      name: `${terminalShell} ${tabs.length + 1}`,
      lines: [],
      currentCommand: '',
      commandHistory: [],
      historyIndex: -1,
      cwd: workspacePath || process.cwd(),
    };
    setTabs(prev => [...prev, newTab]);
    setActiveTabId(newTab.id);
  };

  const closeTerminal = (tabId: string) => {
    if (tabs.length === 1) return; // Don't close the last terminal
    setTabs(prev => prev.filter(t => t.id !== tabId));
    if (activeTabId === tabId) {
      const remaining = tabs.filter(t => t.id !== tabId);
      setActiveTabId(remaining[0]?.id || '');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, tab: TerminalTab) => {
    if (e.key === 'Enter') {
      executeCommand(tab.currentCommand, tab);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (tab.commandHistory.length > 0) {
        const newIndex = tab.historyIndex === -1 
          ? tab.commandHistory.length - 1 
          : Math.max(0, tab.historyIndex - 1);
        setTabs(prev => prev.map(t => 
          t.id === tab.id 
            ? { ...t, historyIndex: newIndex, currentCommand: tab.commandHistory[newIndex] }
            : t
        ));
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (tab.historyIndex >= 0) {
        const newIndex = tab.historyIndex + 1;
        if (newIndex >= tab.commandHistory.length) {
          setTabs(prev => prev.map(t => 
            t.id === tab.id ? { ...t, historyIndex: -1, currentCommand: '' } : t
          ));
        } else {
          setTabs(prev => prev.map(t => 
            t.id === tab.id 
              ? { ...t, historyIndex: newIndex, currentCommand: tab.commandHistory[newIndex] }
              : t
          ));
        }
      }
    }
  };

  const updateCurrentCommand = (tabId: string, command: string) => {
    setTabs(prev => prev.map(t => 
      t.id === tabId ? { ...t, currentCommand: command } : t
    ));
  };

  if (!activeTab) return null;

  return (
    <div className="flex flex-col h-full bg-ide-sidebar text-ide-text font-mono text-sm">
      {/* Terminal Tabs */}
      <div className="flex items-center border-b border-ide-border">
        <div className="flex-1 flex overflow-x-auto">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={`flex items-center px-4 py-2 border-r border-ide-border cursor-pointer ${
                tab.id === activeTabId
                  ? 'bg-ide-sidebar border-b-2 border-ide-accent'
                  : 'bg-ide-border hover:bg-ide-border/50'
              }`}
              onClick={() => setActiveTabId(tab.id)}
            >
              <span className="text-xs mr-2">{tab.name}</span>
              {tabs.length > 1 && (
                <button
                  className="text-ide-text-dim hover:text-ide-text"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTerminal(tab.id);
                  }}
                  title="Close Terminal"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
        <button
          onClick={createNewTerminal}
          className="px-3 py-2 text-xs text-ide-text-dim hover:text-ide-text border-l border-ide-border"
          title="New Terminal"
        >
          +
        </button>
      </div>

      {/* Terminal Content */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-4 space-y-1"
      >
        {activeTab.lines.map((line) => (
          <div
            key={line.id}
            className={`whitespace-pre-wrap ${
              line.type === 'error'
                ? 'text-red-400'
                : line.type === 'command'
                ? 'text-ide-accent font-semibold'
                : 'text-ide-text'
            }`}
          >
            {line.content}
          </div>
        ))}
        {activeTab.lines.length === 0 && (
          <div className="text-ide-text-dim text-xs">
            Terminal ready ({terminalShell})
            {activeTab.cwd && <div>Working directory: {activeTab.cwd}</div>}
          </div>
        )}
      </div>

      {/* Terminal Input */}
      <div className="border-t border-ide-border p-2 flex items-center">
        <span className="text-ide-accent mr-2">{activeTab.cwd ? '>' : '$'}</span>
        <input
          ref={inputRef}
          type="text"
          value={activeTab.currentCommand}
          onChange={(e) => updateCurrentCommand(activeTabId, e.target.value)}
          onKeyDown={(e) => handleKeyDown(e, activeTab)}
          className="flex-1 bg-transparent outline-none text-ide-text"
          placeholder={`Enter command (${terminalShell})...`}
        />
      </div>
    </div>
  );
}
