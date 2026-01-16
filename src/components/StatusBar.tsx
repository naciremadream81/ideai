/**
 * Status Bar Component
 * Bottom status bar showing workspace info, git branch, errors, etc.
 */

import { useWorkspaceStore } from '../stores/workspace';
import { useSettingsStore } from '../stores/settings';

export default function StatusBar() {
  const { workspacePath, openTabs, activeTabId } = useWorkspaceStore();
  const { editor, ai } = useSettingsStore();

  const activeTab = openTabs.find((tab) => tab.id === activeTabId);
  const branch = 'main'; // TODO: Get actual git branch

  return (
    <div className="h-6 bg-ide-sidebar border-t border-ide-border flex items-center justify-between px-4 text-xs">
      <div className="flex items-center gap-4">
        {workspacePath && (
          <span className="text-ide-text-dim truncate max-w-xs">{workspacePath}</span>
        )}
        {branch && (
          <span className="text-ide-text-dim">🌿 {branch}</span>
        )}
        {activeTab && (
          <span className="text-ide-text-dim">
            {activeTab.isDirty && '●'} {activeTab.language || 'plaintext'}
          </span>
        )}
      </div>
      <div className="flex items-center gap-4">
        {ai.enabled && (
          <span className="text-ide-text-dim">
            AI: {ai.provider === 'ollama' ? 'Ollama' : ai.provider}
          </span>
        )}
        <span className="text-ide-text-dim">
          {editor.fontSize}px | Tab: {editor.tabSize}
        </span>
      </div>
    </div>
  );
}
