/**
 * Extensions Panel Component
 * Plugin/extension management and listing
 */

import { useState, useEffect } from 'react';
import { pluginManager, type Plugin } from '../utils/plugins';
import { useWorkspaceStore } from '../stores/workspace';

export default function ExtensionsPanel() {
  const { workspacePath } = useWorkspaceStore();
  const [plugins, setPlugins] = useState<Plugin[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadPlugins();
  }, [workspacePath]);

  const loadPlugins = async () => {
    setIsLoading(true);
    try {
      // Load plugins from workspace plugins directory
      const pluginsDir = workspacePath ? `${workspacePath}/plugins` : 'plugins';
      const loadedPlugins = await pluginManager.loadAllPlugins(pluginsDir);
      setPlugins(loadedPlugins);
    } catch (error) {
      console.error('Failed to load plugins:', error);
      // Try loading from app directory
      try {
        const loadedPlugins = await pluginManager.loadAllPlugins('plugins');
        setPlugins(loadedPlugins);
      } catch (e) {
        console.error('Failed to load plugins from app directory:', e);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-ide-border flex items-center justify-between">
        <h2 className="text-sm font-semibold">Extensions</h2>
        <button
          onClick={loadPlugins}
          className="text-xs text-ide-text-dim hover:text-ide-text"
          title="Refresh Plugins"
        >
          ↻
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="text-center text-ide-text-dim text-sm mt-8">Loading plugins...</div>
        ) : plugins.length === 0 ? (
          <div className="text-center text-ide-text-dim text-sm mt-8">
            <p className="mb-2">No plugins installed</p>
            <p className="text-xs mb-4">
              Plugins are loaded from the <code className="bg-ide-editor px-1 rounded">plugins/</code> directory.
            </p>
            <p className="text-xs text-ide-text-dim">
              Example plugin: <code className="bg-ide-editor px-1 rounded">plugins/hello-world/</code>
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {plugins.map((plugin) => (
              <div key={plugin.id} className="p-3 bg-ide-border rounded">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="font-semibold text-sm">{plugin.manifest.name}</div>
                    <div className="text-xs text-ide-text-dim mt-1">
                      {plugin.manifest.description || 'No description'}
                    </div>
                    <div className="flex items-center gap-3 mt-2 text-xs text-ide-text-dim">
                      <span>v{plugin.manifest.version}</span>
                      <span>
                        {plugin.commands.size} command{plugin.commands.size !== 1 ? 's' : ''}
                      </span>
                      <span>
                        {plugin.panels.size} panel{plugin.panels.size !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Plugin Info */}
      <div className="border-t border-ide-border p-4 text-xs text-ide-text-dim">
        <p className="mb-2 font-semibold">Plugin System</p>
        <p className="text-xs">
          Plugins are TypeScript files that export commands, panels, and status bar items.
          See <code className="bg-ide-editor px-1 rounded">plugins/hello-world/</code> for an example.
        </p>
      </div>
    </div>
  );
}
