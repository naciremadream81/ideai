/**
 * Settings Store
 * Manages app settings, theme, editor preferences, AI provider config
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface AIConfig {
  provider: 'ollama' | 'openai' | 'custom';
  ollamaUrl: string;
  ollamaModel: string;
  openaiUrl: string;
  openaiApiKey: string;
  customUrl: string;
  customApiKey: string;
  model: string;
  enabled: boolean;
  autoRunTerminal: boolean; // Allow AI to run terminal commands automatically
  autoApplyPatches: boolean; // Auto-apply patches (with review option)
}

export interface EditorSettings {
  fontSize: number;
  fontFamily: string;
  tabSize: number;
  wordWrap: boolean;
  minimap: boolean;
  lineNumbers: boolean;
  theme: 'dark' | 'light';
  autoSave: 'off' | 'afterDelay' | 'onFocusChange' | 'onWindowChange'; // VS Code-like auto-save options
  autoSaveDelay: number; // Delay in milliseconds for 'afterDelay' mode
}

export interface TerminalSettings {
  shell: string; // e.g., 'zsh', 'bash', 'powershell'
  fontSize: number;
}

export interface AppSettings {
  editor: EditorSettings;
  ai: AIConfig;
  terminal: TerminalSettings;
}

const defaultSettings: AppSettings = {
  editor: {
    fontSize: 14,
    fontFamily: 'Monaco, "Courier New", monospace',
    tabSize: 2,
    wordWrap: false,
    minimap: true,
    lineNumbers: true,
    theme: 'dark',
    autoSave: 'off', // Default: manual save (user saves with Ctrl/Cmd+S)
    autoSaveDelay: 1000, // 1 second delay for 'afterDelay' mode
  },
  ai: {
    provider: 'ollama',
    ollamaUrl: 'http://localhost:11434',
    ollamaModel: 'llama3',
    openaiUrl: 'https://api.openai.com/v1',
    openaiApiKey: '', // Not persisted - stored in keychain
    customUrl: '',
    customApiKey: '', // Not persisted - stored in keychain
    model: 'llama3',
    enabled: true,
    autoRunTerminal: false,
    autoApplyPatches: false,
  },
  terminal: {
    shell: 'zsh', // Default to zsh on macOS/Linux
    fontSize: 14,
  },
};

interface SettingsState extends AppSettings {
  setEditorSettings: (settings: Partial<EditorSettings>) => void;
  setAIConfig: (config: Partial<AIConfig>) => void;
  setTerminalSettings: (settings: Partial<TerminalSettings>) => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,
      setEditorSettings: (settings) =>
        set((state) => ({
          editor: { ...state.editor, ...settings },
        })),
      setAIConfig: (config) =>
        set((state) => ({
          ai: { ...state.ai, ...config },
        })),
      setTerminalSettings: (settings) =>
        set((state) => ({
          terminal: { ...state.terminal, ...settings },
        })),
      resetSettings: () => set(defaultSettings),
    }),
    {
      name: 'cursor-ide-settings',
      storage: createJSONStorage(() => localStorage),
      // TODO: In production, use Tauri's app data directory
      // For now, localStorage works for MVP
    }
  )
);
