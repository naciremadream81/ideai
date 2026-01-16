/**
 * Sidebar Navigation Component
 * VS Code-style sidebar with Explorer/Search/Git/Extensions tabs
 */

import { useState } from 'react';
import Explorer from './Explorer';
import Search from './Search';
import GitPanel from './GitPanel';
import ExtensionsPanel from './ExtensionsPanel';

type SidebarView = 'explorer' | 'search' | 'git' | 'extensions';

export default function Sidebar() {
  const [activeView, setActiveView] = useState<SidebarView>('explorer');

  const views: Array<{ id: SidebarView; icon: string; label: string; tooltip: string }> = [
    { id: 'explorer', icon: '📁', label: 'Explorer', tooltip: 'File Explorer' },
    { id: 'search', icon: '🔍', label: 'Search', tooltip: 'Search' },
    { id: 'git', icon: '🌿', label: 'Source Control', tooltip: 'Source Control' },
    { id: 'extensions', icon: '🧩', label: 'Extensions', tooltip: 'Extensions' },
  ];

  return (
    <div className="flex h-full bg-ide-sidebar">
      {/* View Icons */}
      <div className="w-12 border-r border-ide-border flex flex-col items-center py-2 gap-2">
        {views.map((view) => (
          <button
            key={view.id}
            onClick={() => setActiveView(view.id)}
            className={`w-10 h-10 flex items-center justify-center rounded hover:bg-ide-border transition-colors ${
              activeView === view.id ? 'bg-ide-border' : ''
            }`}
            title={view.tooltip}
          >
            <span className="text-xl">{view.icon}</span>
          </button>
        ))}
      </div>

      {/* Active View Content */}
      <div className="flex-1 overflow-hidden">
        {activeView === 'explorer' && <Explorer />}
        {activeView === 'search' && <Search />}
        {activeView === 'git' && <GitPanel />}
        {activeView === 'extensions' && <ExtensionsPanel />}
      </div>
    </div>
  );
}
