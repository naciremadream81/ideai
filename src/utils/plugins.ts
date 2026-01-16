/**
 * Plugin System Utilities
 * Loads and manages plugins from the plugins/ directory
 */

export interface PluginManifest {
  name: string;
  version: string;
  description?: string;
  main: string; // Entry point file (e.g., index.ts)
  commands?: PluginCommand[];
  panels?: PluginPanel[];
  statusBarItems?: PluginStatusBarItem[];
}

export interface PluginCommand {
  id: string;
  label: string;
  handler: () => void | Promise<void>;
}

export interface PluginPanel {
  id: string;
  label: string;
  component: React.ComponentType;
  icon?: string;
}

export interface PluginStatusBarItem {
  id: string;
  label: string;
  onClick?: () => void;
}

export interface Plugin {
  manifest: PluginManifest;
  id: string;
  path: string;
  commands: Map<string, PluginCommand>;
  panels: Map<string, PluginPanel>;
  statusBarItems: Map<string, PluginStatusBarItem>;
}

class PluginManager {
  private plugins: Map<string, Plugin> = new Map();

  /**
   * Load a plugin from a directory
   */
  async loadPlugin(pluginPath: string): Promise<Plugin> {
    try {
      // Read plugin manifest
      const manifestPath = `${pluginPath}/plugin.json`;
      const { invoke } = await import('@tauri-apps/api/core');
      // Note: Plugin paths should be within workspace, but for now we allow reading from app directory
      // TODO: Validate plugin path is within workspace or app directory
      const manifestContent = await invoke<string>('read_file', {
        workspacePath: pluginPath, // Use plugin directory as workspace for validation
        filePath: manifestPath,
      });
      const manifest: PluginManifest = JSON.parse(manifestContent);

      // Create plugin instance
      const plugin: Plugin = {
        manifest,
        id: manifest.name.toLowerCase().replace(/\s+/g, '-'),
        path: pluginPath,
        commands: new Map(),
        panels: new Map(),
        statusBarItems: new Map(),
      };

      // Load plugin code (dynamically import)
      // Note: In production, this would need proper module loading
      // For MVP, we'll expose a plugin API that plugins can call
      this.plugins.set(plugin.id, plugin);

      return plugin;
    } catch (error) {
      console.error(`Failed to load plugin from ${pluginPath}:`, error);
      throw error;
    }
  }

  /**
   * Load all plugins from the plugins directory
   */
  async loadAllPlugins(pluginsDir: string = 'plugins'): Promise<Plugin[]> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const entries = await invoke<Array<{ name: string; is_dir: boolean }>>('read_dir', {
        dirPath: pluginsDir,
      });

      const pluginDirs = entries.filter(e => e.is_dir);
      const plugins: Plugin[] = [];

      for (const dir of pluginDirs) {
        try {
          const plugin = await this.loadPlugin(`${pluginsDir}/${dir.name}`);
          plugins.push(plugin);
        } catch (error) {
          console.error(`Failed to load plugin ${dir.name}:`, error);
        }
      }

      return plugins;
    } catch (error) {
      console.error(`Failed to scan plugins directory ${pluginsDir}:`, error);
      return [];
    }
  }

  /**
   * Register a command from a plugin
   */
  registerCommand(pluginId: string, command: PluginCommand): void {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }
    plugin.commands.set(command.id, command);
  }

  /**
   * Register a panel from a plugin
   */
  registerPanel(pluginId: string, panel: PluginPanel): void {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }
    plugin.panels.set(panel.id, panel);
  }

  /**
   * Register a status bar item from a plugin
   */
  registerStatusBarItem(pluginId: string, item: PluginStatusBarItem): void {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }
    plugin.statusBarItems.set(item.id, item);
  }

  /**
   * Get all registered commands
   */
  getAllCommands(): Map<string, PluginCommand> {
    const allCommands = new Map<string, PluginCommand>();
    for (const plugin of this.plugins.values()) {
      for (const [id, command] of plugin.commands) {
        allCommands.set(`${plugin.id}.${id}`, command);
      }
    }
    return allCommands;
  }

  /**
   * Get all registered panels
   */
  getAllPanels(): Map<string, PluginPanel> {
    const allPanels = new Map<string, PluginPanel>();
    for (const plugin of this.plugins.values()) {
      for (const [id, panel] of plugin.panels) {
        allPanels.set(`${plugin.id}.${id}`, panel);
      }
    }
    return allPanels;
  }

  /**
   * Get all status bar items
   */
  getAllStatusBarItems(): Map<string, PluginStatusBarItem> {
    const allItems = new Map<string, PluginStatusBarItem>();
    for (const plugin of this.plugins.values()) {
      for (const [id, item] of plugin.statusBarItems) {
        allItems.set(`${plugin.id}.${id}`, item);
      }
    }
    return allItems;
  }

  /**
   * Get a plugin by ID
   */
  getPlugin(pluginId: string): Plugin | undefined {
    return this.plugins.get(pluginId);
  }

  /**
   * Get all plugins
   */
  getAllPlugins(): Plugin[] {
    return Array.from(this.plugins.values());
  }
}

// Global plugin manager instance
export const pluginManager = new PluginManager();

/**
 * Plugin API exposed to plugins
 * Plugins use this API to register commands, panels, etc.
 */
export const PluginAPI = {
  /**
   * Register a command that can be invoked from the command palette
   */
  registerCommand: (command: PluginCommand) => {
    // In a real implementation, we'd get the plugin ID from context
    // For MVP, we'll use a global registry
    (window as any).__currentPluginAPI?.registerCommand(command);
  },

  /**
   * Register a sidebar panel
   */
  registerPanel: (panel: PluginPanel) => {
    (window as any).__currentPluginAPI?.registerPanel(panel);
  },

  /**
   * Register a status bar item
   */
  registerStatusBarItem: (item: PluginStatusBarItem) => {
    (window as any).__currentPluginAPI?.registerStatusBarItem(item);
  },

  /**
   * Read workspace files (for plugin use)
   */
  readWorkspaceFiles: async (pattern?: string): Promise<string[]> => {
    const { useWorkspaceStore } = await import('../stores/workspace');
    const { workspacePath, fileTree } = useWorkspaceStore.getState();
    if (!workspacePath) return [];

    // Simple pattern matching (in production, use proper glob matching)
    const files: string[] = [];
    const collectFiles = (nodes: any[]) => {
      for (const node of nodes) {
        if (!node.isDir) {
          if (!pattern || node.path.includes(pattern)) {
            files.push(node.path);
          }
        }
        if (node.children) {
          collectFiles(node.children);
        }
      }
    };
    collectFiles(fileTree);
    return files;
  },
};

// Expose PluginAPI globally for plugins
if (typeof window !== 'undefined') {
  (window as any).PluginAPI = PluginAPI;
}
