/**
 * Workspace store - manages workspace state, file tree, indexing, and patches
 */

import { create } from 'zustand';
import type { FileNode, EditorTab, PatchSet, Workspace } from '../types/protocol';
import { scanFiles, searchFiles as ripgrepSearch, getSymbols } from '../utils/indexing';
import { backendClient } from '../utils/backend';
import { loadProjectSettings, type ProjectSettings } from '../utils/project-settings';
import { collectFilePaths } from '../utils/file-search';

interface WorkspaceState {
  // Workspace
  currentWorkspace: Workspace | null;
  workspacePath: string | null;
  projectSettings: ProjectSettings | null;
  
  // File tree
  fileTree: FileNode[];
  isLoadingTree: boolean;
  allFilePaths: string[]; // Indexed file paths for quick search
  
  // Editor
  openTabs: EditorTab[];
  activeTabId: string | null;
  
  // Indexing
  searchResults: any[];
  symbols: Map<string, any[]>;
  
  // Patches
  patches: PatchSet[];
  selectedPatchId: string | null;
  
  // Actions
  openWorkspace: (path: string) => Promise<void>;
  refreshFileTree: () => Promise<void>;
  openFile: (path: string) => Promise<void>;
  saveFile: (tabId: string) => Promise<void>;
  createFile: (parentPath: string, name: string, isDir: boolean) => Promise<void>;
  renameFile: (oldPath: string, newPath: string) => Promise<void>;
  deleteFile: (path: string, isDir: boolean) => Promise<void>;
  closeTab: (tabId: string) => void;
  setActiveTab: (tabId: string) => void;
  updateTabContent: (tabId: string, content: string) => void;
  search: (query: string) => Promise<void>;
  loadSymbols: (filePath: string) => Promise<void>;
  loadPatches: () => Promise<void>;
  selectPatch: (patchId: string | null) => void;
  applyPatch: (patchId: string) => Promise<void>;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  // Initial state
  currentWorkspace: null,
  workspacePath: null,
  projectSettings: null,
  fileTree: [],
  isLoadingTree: false,
  allFilePaths: [],
  openTabs: [],
  activeTabId: null,
  searchResults: [],
  symbols: new Map(),
  patches: [],
  selectedPatchId: null,

  // Open a workspace
  openWorkspace: async (path: string) => {
    try {
      // Register with backend
      const workspace = await backendClient.registerWorkspace(path, path.split('/').pop() || 'Workspace');
      
      // Load project settings
      const projectSettings = await loadProjectSettings(path);
      
      set({
        currentWorkspace: workspace,
        workspacePath: path,
        projectSettings,
      });

      // Scan files
      await get().refreshFileTree();
      
      // Load patches
      await get().loadPatches();
    } catch (error) {
      console.error('Failed to open workspace:', error);
    }
  },

  // Refresh file tree
  refreshFileTree: async () => {
    const { workspacePath } = get();
    if (!workspacePath) return;

    set({ isLoadingTree: true });
    try {
      const tree = await scanFiles(workspacePath);
      // Index all file paths for quick search
      const allPaths = collectFilePaths(tree);
      set({ fileTree: tree, allFilePaths: allPaths, isLoadingTree: false });
    } catch (error) {
      console.error('Failed to refresh file tree:', error);
      set({ isLoadingTree: false });
    }
  },

  // Open a file in the editor
  openFile: async (path: string) => {
    const { openTabs, workspacePath } = get();
    if (!workspacePath) {
      console.error('No workspace open');
      return;
    }
    
    // Check if already open
    const existingTab = openTabs.find((tab) => tab.path === path);
    if (existingTab) {
      get().setActiveTab(existingTab.id);
      return;
    }

    // Read file content using Tauri command
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const content = await invoke<string>('read_file', { 
        workspacePath,
        filePath: path 
      });

      const newTab: EditorTab = {
        id: `tab-${Date.now()}`,
        path,
        content,
        isDirty: false,
        language: getLanguageFromPath(path),
      };

      set({
        openTabs: [...openTabs, newTab],
        activeTabId: newTab.id,
      });

      // Load symbols for TypeScript files
      if (path.endsWith('.ts') || path.endsWith('.tsx')) {
        await get().loadSymbols(path);
      }
    } catch (error) {
      console.error('Failed to open file:', error);
    }
  },

  // Save a file
  saveFile: async (tabId: string) => {
    const { openTabs, workspacePath } = get();
    if (!workspacePath) {
      throw new Error('No workspace open');
    }
    const tab = openTabs.find((t) => t.id === tabId);
    if (!tab || !tab.isDirty) return;

    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('write_file', {
        workspacePath,
        filePath: tab.path,
        content: tab.content,
      });

      // Update tab to mark as saved
      const newTabs = openTabs.map((t) =>
        t.id === tabId ? { ...t, isDirty: false } : t
      );
      set({ openTabs: newTabs });
    } catch (error) {
      console.error('Failed to save file:', error);
      throw error;
    }
  },

  // Create a file or directory
  createFile: async (parentPath: string, name: string, isDir: boolean) => {
    const { workspacePath } = get();
    if (!workspacePath) {
      throw new Error('No workspace open');
    }
    const path = `${parentPath}/${name}`;
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('create_file_or_dir', {
        workspacePath,
        path,
        isDir,
      });

      // Refresh file tree
      await get().refreshFileTree();
    } catch (error) {
      console.error('Failed to create file:', error);
      throw error;
    }
  },

  // Rename a file or directory
  renameFile: async (oldPath: string, newPath: string) => {
    const { workspacePath } = get();
    if (!workspacePath) {
      throw new Error('No workspace open');
    }
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('rename_file_or_dir', {
        workspacePath,
        oldPath,
        newPath,
      });

      // Update tabs if file is open
      const { openTabs } = get();
      const newTabs = openTabs.map((tab) =>
        tab.path === oldPath ? { ...tab, path: newPath } : tab
      );
      set({ openTabs: newTabs });

      // Refresh file tree
      await get().refreshFileTree();
    } catch (error) {
      console.error('Failed to rename file:', error);
      throw error;
    }
  },

  // Delete a file or directory
  deleteFile: async (path: string, isDir: boolean) => {
    const { workspacePath } = get();
    if (!workspacePath) {
      throw new Error('No workspace open');
    }
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('delete_file_or_dir', {
        workspacePath,
        path,
        recursive: isDir,
      });

      // Close tabs if file is open
      const { openTabs } = get();
      const tabsToClose = openTabs.filter((tab) => tab.path === path || tab.path.startsWith(path + '/'));
      for (const tab of tabsToClose) {
        get().closeTab(tab.id);
      }

      // Refresh file tree
      await get().refreshFileTree();
    } catch (error) {
      console.error('Failed to delete file:', error);
      throw error;
    }
  },

  // Close a tab
  closeTab: (tabId: string) => {
    const { openTabs, activeTabId } = get();
    const newTabs = openTabs.filter((tab) => tab.id !== tabId);
    
    let newActiveTabId = activeTabId;
    if (activeTabId === tabId) {
      // If closing active tab, activate the previous one or first one
      const index = openTabs.findIndex((tab) => tab.id === tabId);
      if (index > 0) {
        newActiveTabId = openTabs[index - 1].id;
      } else if (newTabs.length > 0) {
        newActiveTabId = newTabs[0].id;
      } else {
        newActiveTabId = null;
      }
    }

    set({
      openTabs: newTabs,
      activeTabId: newActiveTabId,
    });
  },

  // Set active tab
  setActiveTab: (tabId: string) => {
    set({ activeTabId: tabId });
  },

  // Update tab content
  updateTabContent: (tabId: string, content: string) => {
    const { openTabs } = get();
    const newTabs = openTabs.map((tab) =>
      tab.id === tabId ? { ...tab, content, isDirty: true } : tab
    );
    set({ openTabs: newTabs });
  },

  // Search files
  search: async (query: string) => {
    const { workspacePath } = get();
    if (!workspacePath || !query) {
      set({ searchResults: [] });
      return;
    }

    try {
      const results = await ripgrepSearch(query, workspacePath);
      set({ searchResults: results });
    } catch (error) {
      console.error('Search failed:', error);
      set({ searchResults: [] });
    }
  },

  // Load symbols for a file
  loadSymbols: async (filePath: string) => {
    try {
      const symbols = await getSymbols(filePath);
      const { symbols: currentSymbols } = get();
      const newSymbols = new Map(currentSymbols);
      newSymbols.set(filePath, symbols);
      set({ symbols: newSymbols });
    } catch (error) {
      console.error('Failed to load symbols:', error);
    }
  },

  // Load patches from backend
  loadPatches: async () => {
    const { currentWorkspace } = get();
    if (!currentWorkspace) return;

    try {
      const patches = await backendClient.getPendingPatches(currentWorkspace.id);
      set({ patches });
    } catch (error) {
      console.error('Failed to load patches:', error);
    }
  },

  // Select a patch for review
  selectPatch: (patchId: string | null) => {
    set({ selectedPatchId: patchId });
  },

  // Apply a patch (after approval)
  applyPatch: async (patchId: string) => {
    const { patches, currentWorkspace } = get();
    const patch = patches.find((p) => p.id === patchId);
    if (!patch || !currentWorkspace) return;

    try {
      const { invoke } = await import('@tauri-apps/api/core');
      
      // Create unified diff from patch files
      const unifiedDiff = patch.files.map((f) => f.unifiedDiff).join('\n');
      const filePaths = patch.files.map((f) => f.path);

      // Apply patch via Tauri
      await invoke('apply_patch', {
        patch: unifiedDiff,
        files: filePaths,
      });

      // Update patch status
      await backendClient.updatePatchStatus(currentWorkspace.id, patchId, 'applied');

      // Reload patches
      await get().loadPatches();
    } catch (error) {
      console.error('Failed to apply patch:', error);
      throw error;
    }
  },
}));

/**
 * Helper to determine language from file path
 */
function getLanguageFromPath(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase();
  const languageMap: Record<string, string> = {
    ts: 'typescript',
    tsx: 'typescript',
    js: 'javascript',
    jsx: 'javascript',
    py: 'python',
    rs: 'rust',
    go: 'go',
    java: 'java',
    cpp: 'cpp',
    c: 'c',
    html: 'html',
    css: 'css',
    json: 'json',
    md: 'markdown',
    yaml: 'yaml',
    yml: 'yaml',
  };
  return languageMap[ext || ''] || 'plaintext';
}
