/**
 * Project Settings Utilities
 * Handles .clbb.json (Cursor-little-big-brother) project configuration files
 */

import { invoke } from '@tauri-apps/api/core';

export interface ProjectSettings {
  // Editor settings (workspace-specific overrides)
  editor?: {
    tabSize?: number;
    wordWrap?: boolean;
    fontSize?: number;
    fontFamily?: string;
  };
  
  // AI settings (workspace-specific)
  ai?: {
    enabled?: boolean;
    provider?: 'ollama' | 'openai' | 'custom';
    model?: string;
    ollamaUrl?: string;
    openaiUrl?: string;
    customUrl?: string;
  };
  
  // Workspace-specific ignore patterns
  ignore?: {
    patterns?: string[];
    files?: string[];
  };
  
  // RAG indexing settings
  indexing?: {
    enabled?: boolean;
    chunkSize?: number;
    excludedPatterns?: string[];
  };
  
  // Git settings
  git?: {
    autoStage?: boolean;
    defaultBranch?: string;
  };
  
  // Plugin settings
  plugins?: {
    enabled?: string[];
    disabled?: string[];
  };
}

const SETTINGS_FILENAME = '.clbb.json';

/**
 * Load project settings from workspace root
 */
export async function loadProjectSettings(workspacePath: string): Promise<ProjectSettings | null> {
  try {
    const settingsPath = `${workspacePath}/${SETTINGS_FILENAME}`;
    const content = await invoke<string>('read_file', {
      workspacePath,
      filePath: settingsPath,
    });
    return JSON.parse(content) as ProjectSettings;
  } catch (error) {
    // Settings file doesn't exist or can't be read - that's okay
    return null;
  }
}

/**
 * Save project settings to workspace root
 */
export async function saveProjectSettings(
  workspacePath: string,
  settings: ProjectSettings
): Promise<void> {
  const settingsPath = `${workspacePath}/${SETTINGS_FILENAME}`;
  const content = JSON.stringify(settings, null, 2);
  
  await invoke('write_file', {
    workspacePath,
    filePath: settingsPath,
    content,
  });
}

/**
 * Merge project settings with global settings
 * Project settings override global settings
 */
export function mergeSettings(
  globalSettings: any,
  projectSettings: ProjectSettings | null
): any {
  if (!projectSettings) {
    return globalSettings;
  }

  const merged = { ...globalSettings };

  if (projectSettings.editor) {
    merged.editor = {
      ...merged.editor,
      ...projectSettings.editor,
    };
  }

  if (projectSettings.ai) {
    merged.ai = {
      ...merged.ai,
      ...projectSettings.ai,
    };
  }

  return merged;
}

/**
 * Get ignore patterns for workspace (from .clbb.json and .gitignore)
 */
export async function getIgnorePatterns(workspacePath: string): Promise<string[]> {
  const patterns: string[] = [];
  
  // Load from project settings
  const settings = await loadProjectSettings(workspacePath);
  if (settings?.ignore?.patterns) {
    patterns.push(...settings.ignore.patterns);
  }
  
  // Load from .gitignore if exists
  try {
    const gitignorePath = `${workspacePath}/.gitignore`;
    const gitignoreContent = await invoke<string>('read_file', {
      filePath: gitignorePath,
    });
    const gitignoreLines = gitignoreContent.split('\n').filter(line => {
      const trimmed = line.trim();
      return trimmed && !trimmed.startsWith('#');
    });
    patterns.push(...gitignoreLines);
  } catch (error) {
    // .gitignore doesn't exist - that's okay
  }
  
  // Load from .clbbignore if exists
  try {
    const clbbignorePath = `${workspacePath}/.clbbignore`;
    const clbbignoreContent = await invoke<string>('read_file', {
      workspacePath,
      filePath: clbbignorePath,
    });
    const clbbignoreLines = clbbignoreContent.split('\n').filter(line => {
      const trimmed = line.trim();
      return trimmed && !trimmed.startsWith('#');
    });
    patterns.push(...clbbignoreLines);
  } catch (error) {
    // .clbbignore doesn't exist - that's okay
  }
  
  return patterns;
}
