/**
 * Editor Component with Monaco Editor
 * Supports tabs, splits (horizontal/vertical), and code editing
 */

import { useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import { useWorkspaceStore } from '../stores/workspace';
import { useSettingsStore } from '../stores/settings';

export type SplitDirection = 'horizontal' | 'vertical' | null;

interface EditorGroup {
  id: string;
  tabs: string[]; // Tab IDs in this group
  activeTabId: string | null;
}

export default function EditorComponent() {
  const openTabs = useWorkspaceStore((state) => state.openTabs);
  const activeTabId = useWorkspaceStore((state) => state.activeTabId);
  const setActiveTab = useWorkspaceStore((state) => state.setActiveTab);
  const closeTab = useWorkspaceStore((state) => state.closeTab);
  const updateTabContent = useWorkspaceStore((state) => state.updateTabContent);
  const saveFile = useWorkspaceStore((state) => state.saveFile);
  
  // Settings
  const editorSettings = useSettingsStore((state: { editor: any }) => state.editor);
  const fontSize = editorSettings.fontSize;
  const tabSize = editorSettings.tabSize;
  const wordWrap = editorSettings.wordWrap;
  const autoSave = editorSettings.autoSave;
  const autoSaveDelay = editorSettings.autoSaveDelay;
  
  // Split state
  const [splitDirection, setSplitDirection] = useState<SplitDirection>(null);
  const [editorGroups, setEditorGroups] = useState<EditorGroup[]>([
    { id: 'group-1', tabs: [], activeTabId: null }
  ]);
  const [splitRatio, setSplitRatio] = useState(50); // Percentage for split

  // Update editor groups when tabs change
  useEffect(() => {
    if (openTabs.length > 0 && editorGroups[0].tabs.length === 0) {
      // Initialize first group with all tabs
      setEditorGroups([{
        id: 'group-1',
        tabs: openTabs.map(t => t.id),
        activeTabId: activeTabId || openTabs[0].id
      }]);
    } else {
      // Update groups with current tabs
      setEditorGroups(groups => groups.map(group => ({
        ...group,
        tabs: group.tabs.filter(tabId => openTabs.some(t => t.id === tabId)),
        activeTabId: group.activeTabId && openTabs.some(t => t.id === group.activeTabId) 
          ? group.activeTabId 
          : group.tabs.find(tabId => openTabs.some(t => t.id === tabId)) || null
      })));
    }
  }, [openTabs, activeTabId]);

  // Auto-save timer refs
  const autoSaveTimers = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const previousActiveTabId = useRef<string | null>(null);

  const handleEditorChange = (value: string | undefined, tabId: string) => {
    if (value !== undefined) {
      updateTabContent(tabId, value);
      
      // Handle auto-save based on settings
      if (autoSave === 'afterDelay') {
        // Clear existing timer for this tab
        const existingTimer = autoSaveTimers.current.get(tabId);
        if (existingTimer) {
          clearTimeout(existingTimer);
        }
        
        // Set new timer
        const timer = setTimeout(() => {
          const tab = openTabs.find(t => t.id === tabId);
          if (tab && tab.isDirty) {
            saveFile(tabId).catch(err => {
              console.error('Auto-save failed:', err);
            });
          }
          autoSaveTimers.current.delete(tabId);
        }, autoSaveDelay);
        
        autoSaveTimers.current.set(tabId, timer);
      }
    }
  };

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      autoSaveTimers.current.forEach(timer => clearTimeout(timer));
      autoSaveTimers.current.clear();
    };
  }, []);

  // Handle auto-save on focus change
  useEffect(() => {
    if (autoSave === 'onFocusChange') {
      const handleBlur = () => {
        const activeTab = openTabs.find(t => t.id === activeTabId);
        if (activeTab && activeTab.isDirty) {
          saveFile(activeTabId!).catch(err => {
            console.error('Auto-save failed:', err);
          });
        }
      };
      
      window.addEventListener('blur', handleBlur);
      return () => window.removeEventListener('blur', handleBlur);
    }
  }, [autoSave, activeTabId, openTabs, saveFile]);

  // Handle auto-save on window change (when tab becomes inactive)
  useEffect(() => {
    if (autoSave === 'onWindowChange') {
      if (previousActiveTabId.current && previousActiveTabId.current !== activeTabId) {
        const previousTab = openTabs.find(t => t.id === previousActiveTabId.current);
        if (previousTab && previousTab.isDirty) {
          saveFile(previousActiveTabId.current).catch(err => {
            console.error('Auto-save failed:', err);
          });
        }
      }
      
      previousActiveTabId.current = activeTabId;
    }
  }, [activeTabId, openTabs, autoSave, saveFile]);

  const handleSplit = (direction: 'horizontal' | 'vertical') => {
    if (splitDirection === null) {
      setSplitDirection(direction);
      // Split current editor group
      const currentGroup = editorGroups[0];
      const newGroup: EditorGroup = {
        id: `group-${Date.now()}`,
        tabs: [],
        activeTabId: null
      };
      setEditorGroups([currentGroup, newGroup]);
    } else {
      // Remove split
      const allTabs = editorGroups.flatMap(g => g.tabs);
      setSplitDirection(null);
      setEditorGroups([{
        id: 'group-1',
        tabs: allTabs,
        activeTabId: activeTabId || allTabs[0] || null
      }]);
    }
  };

  const handleSave = async (tabId: string) => {
    await saveFile(tabId);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + S: Save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (activeTabId) {
          handleSave(activeTabId);
        }
      }
      // Ctrl/Cmd + K, S: Split vertically
      if ((e.ctrlKey || e.metaKey) && e.key === 'k' && e.shiftKey) {
        e.preventDefault();
        handleSplit('vertical');
      }
      // Ctrl/Cmd + K, H: Split horizontally  
      if ((e.ctrlKey || e.metaKey) && e.key === 'k' && !e.shiftKey) {
        // This is a two-key combo, we'd need to track it better
        // For now, use Ctrl/Cmd + \ for horizontal split
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTabId]);

  const renderEditorGroup = (group: EditorGroup, _index?: number) => {
    const groupTabs = openTabs.filter(t => group.tabs.includes(t.id));
    const activeTab = groupTabs.find(t => t.id === (group.activeTabId || group.tabs[0]));

    return (
      <div key={group.id} className="flex-1 flex flex-col bg-ide-editor overflow-hidden">
        {/* Tab Bar */}
        <div className="flex items-center bg-ide-sidebar border-b border-ide-border overflow-x-auto">
          {groupTabs.map((tab) => (
            <div
              key={tab.id}
              className={`flex items-center px-4 py-2 border-r border-ide-border cursor-pointer ${
                tab.id === group.activeTabId
                  ? 'bg-ide-editor border-b-2 border-ide-accent'
                  : 'bg-ide-sidebar hover:bg-ide-border'
              }`}
              onClick={() => {
                setActiveTab(tab.id);
                setEditorGroups(groups => groups.map(g => 
                  g.id === group.id ? { ...g, activeTabId: tab.id } : g
                ));
              }}
            >
              <span className="text-sm mr-2 truncate max-w-xs">{tab.path.split('/').pop() || 'Untitled'}</span>
              {tab.isDirty && <span className="text-ide-text-dim">●</span>}
              <button
                className="ml-2 text-ide-text-dim hover:text-ide-text"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                title="Close"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        {/* Editor */}
        {activeTab && (
          <div className="flex-1 relative">
            <Editor
              height="100%"
              language={activeTab.language || 'plaintext'}
              value={activeTab.content}
              onChange={(value) => handleEditorChange(value, activeTab.id)}
              theme="vs-dark"
              options={{
                minimap: { enabled: true },
                fontSize,
                wordWrap: wordWrap ? 'on' : 'off',
                automaticLayout: true,
                scrollBeyondLastLine: false,
                tabSize,
                insertSpaces: true,
              }}
            />
            {activeTab.isDirty && (
              <div className="absolute top-2 right-2 text-xs text-ide-text-dim bg-ide-sidebar px-2 py-1 rounded">
                Unsaved changes - Press Ctrl/Cmd+S to save
              </div>
            )}
          </div>
        )}

        {!activeTab && groupTabs.length === 0 && (
          <div className="flex-1 flex items-center justify-center text-ide-text-dim">
            <div className="text-center">
              <p className="text-sm">No files in this editor group</p>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (openTabs.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-ide-editor text-ide-text-dim">
        <div className="text-center">
          <p className="text-lg mb-2">No files open</p>
          <p className="text-sm">Open a file from the Explorer to start editing</p>
          <div className="mt-4 text-xs space-y-1">
            <p>Keyboard Shortcuts:</p>
            <p>Ctrl/Cmd+S - Save file</p>
            <p>Ctrl/Cmd+K, S - Split editor vertically</p>
            <p>Ctrl/Cmd+\\ - Split editor horizontally</p>
          </div>
        </div>
      </div>
    );
  }

  // Render split or single editor
  if (splitDirection === 'vertical' && editorGroups.length === 2) {
    return (
      <div className="flex-1 flex flex-row bg-ide-editor overflow-hidden">
        <div className="flex-1" style={{ width: `${splitRatio}%` }}>
          {renderEditorGroup(editorGroups[0], 0)}
        </div>
        <div 
          className="w-1 bg-ide-border cursor-col-resize hover:bg-ide-accent"
          onMouseDown={(e) => {
            e.preventDefault();
            const startX = e.clientX;
            const startRatio = splitRatio;
            
            const handleMouseMove = (moveEvent: MouseEvent) => {
              const deltaX = moveEvent.clientX - startX;
              const containerWidth = (e.currentTarget.parentElement?.clientWidth || 1);
              const newRatio = Math.max(10, Math.min(90, startRatio + (deltaX / containerWidth) * 100));
              setSplitRatio(newRatio);
            };
            
            const handleMouseUp = () => {
              window.removeEventListener('mousemove', handleMouseMove);
              window.removeEventListener('mouseup', handleMouseUp);
            };
            
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
          }}
        />
        <div className="flex-1" style={{ width: `${100 - splitRatio}%` }}>
          {renderEditorGroup(editorGroups[1])}
        </div>
      </div>
    );
  }

  if (splitDirection === 'horizontal' && editorGroups.length === 2) {
    return (
      <div className="flex-1 flex flex-col bg-ide-editor overflow-hidden">
        <div className="flex-1" style={{ height: `${splitRatio}%` }}>
          {renderEditorGroup(editorGroups[0], 0)}
        </div>
        <div 
          className="h-1 bg-ide-border cursor-row-resize hover:bg-ide-accent"
          onMouseDown={(e) => {
            e.preventDefault();
            const startY = e.clientY;
            const startRatio = splitRatio;
            
            const handleMouseMove = (moveEvent: MouseEvent) => {
              const deltaY = moveEvent.clientY - startY;
              const containerHeight = (e.currentTarget.parentElement?.clientHeight || 1);
              const newRatio = Math.max(10, Math.min(90, startRatio + (deltaY / containerHeight) * 100));
              setSplitRatio(newRatio);
            };
            
            const handleMouseUp = () => {
              window.removeEventListener('mousemove', handleMouseMove);
              window.removeEventListener('mouseup', handleMouseUp);
            };
            
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
          }}
        />
        <div className="flex-1" style={{ height: `${100 - splitRatio}%` }}>
          {renderEditorGroup(editorGroups[1])}
        </div>
      </div>
    );
  }

  // Single editor view
  return renderEditorGroup(editorGroups[0]);
}
