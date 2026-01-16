/**
 * AI Panel store - manages AI chat and composer state
 */

import { create } from 'zustand';
import { backendClient } from '../utils/backend';
import type { PatchSet } from '../types/protocol';
import { parseSlashCommand, buildCommandPrompt, type CommandContext } from '../utils/ai-commands';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Array<{ file: string; line: number; content: string }>;
  timestamp: Date;
}

interface AIState {
  // Chat
  messages: Message[];
  isLoading: boolean;
  
  // Composer
  composerMode: boolean;
  composerPlan: string[];
  currentStep: number;
  generatedPatches: PatchSet[];
  
  // Actions
  sendMessage: (content: string, options?: { hasSlashCommand?: boolean }) => Promise<void>;
  clearChat: () => void;
  startComposer: (task: string) => Promise<void>;
  generatePatch: (step: number) => Promise<PatchSet | null>;
  toggleComposerMode: () => void;
}

export const useAIStore = create<AIState>((set, get) => ({
  // Initial state
  messages: [],
  isLoading: false,
  composerMode: false,
  composerPlan: [],
  currentStep: 0,
  generatedPatches: [],

  // Send a message to AI
  sendMessage: async (content: string, options?: { hasSlashCommand?: boolean }) => {
    // Get context for slash commands
    const { useWorkspaceStore } = await import('./workspace');
    const workspaceState = useWorkspaceStore.getState();
    const activeTab = workspaceState.openTabs.find(t => t.id === workspaceState.activeTabId);
    
    // Parse slash command
    const { command, rest } = parseSlashCommand(content);
    let finalContent = content;
    let displayContent = content;

    if (command) {
      // Build command-specific prompt
      const context: CommandContext = {
        workspacePath: workspaceState.workspacePath,
        currentFile: activeTab?.path || null,
        selectedText: null, // TODO: Get from editor selection
        openFiles: workspaceState.openTabs.map(t => t.path),
      };
      
      finalContent = buildCommandPrompt(command, rest, context);
      displayContent = `${command} ${rest}`.trim();
    }

    const message: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: displayContent,
      timestamp: new Date(),
    };

    set({
      messages: [...get().messages, message],
      isLoading: true,
    });

    try {
      // In production, this would call your AI backend with finalContent
      // For now, return a mock response
      await new Promise((resolve) => setTimeout(resolve, 1000));

      let responseContent = '';
      if (command) {
        switch (command) {
          case '/explain':
            responseContent = `**Explanation:**\n\n${finalContent}\n\n*(This is a mock response. In production, this would explain the code with context from your codebase.)*`;
            break;
          case '/refactor':
            responseContent = `**Refactored Code:**\n\n\`\`\`\n// Refactored version would appear here\n\`\`\`\n\n*(This is a mock response. In production, this would provide refactored code.)*`;
            break;
          case '/fix':
            responseContent = `**Fixed Code:**\n\n\`\`\`\n// Fixed version would appear here\n\`\`\`\n\n*(This is a mock response. In production, this would identify and fix bugs.)*`;
            break;
          case '/generate':
            responseContent = `**Generated Code:**\n\n\`\`\`\n// Generated code would appear here\n\`\`\`\n\n*(This is a mock response. In production, this would generate the requested code.)*`;
            break;
          case '/tests':
            responseContent = `**Generated Tests:**\n\n\`\`\`\n// Unit tests would appear here\n\`\`\`\n\n*(This is a mock response. In production, this would generate comprehensive tests.)*`;
            break;
          case '/doc':
            responseContent = `**Generated Documentation:**\n\n\`\`\`\n/**\n * Documentation would appear here\n */\n\`\`\`\n\n*(This is a mock response. In production, this would generate proper documentation.)*`;
            break;
        }
      } else {
        responseContent = `I understand you want to: ${content}\n\nThis is a mock response. In production, this would call your AI backend with full codebase context.`;
      }

      const response: Message = {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: responseContent,
        timestamp: new Date(),
      };

      set({
        messages: [...get().messages, response],
        isLoading: false,
      });
    } catch (error) {
      console.error('Failed to send message:', error);
      set({ isLoading: false });
    }
  },

  // Clear chat history
  clearChat: () => {
    set({ messages: [] });
  },

  // Start composer mode with a task
  startComposer: async (task: string) => {
    set({
      composerMode: true,
      composerPlan: [],
      currentStep: 0,
    });

    // Generate a plan (mock for now)
    const plan = [
      'Analyze the codebase structure',
      'Identify files that need changes',
      'Generate patch set with modifications',
      'Request approval before applying',
    ];

    set({ composerPlan: plan });
  },

  // Generate a patch for a composer step
  generatePatch: async (step: number): Promise<PatchSet | null> => {
    // In production, this would call your AI backend to generate actual patches
    // For now, return null (mock)
    return null;
  },

  // Toggle composer mode
  toggleComposerMode: () => {
    set({ composerMode: !get().composerMode });
  },
}));
