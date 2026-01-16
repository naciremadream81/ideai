/**
 * RAG Indexing Store
 * Manages codebase indexing state and operations
 */

import { create } from 'zustand';
import { indexFile, searchCodeChunks, deleteFileIndex, type CodeChunk } from '../utils/rag';

interface RAGState {
  // Indexing state
  isIndexing: boolean;
  indexedFiles: Set<string>;
  indexingProgress: { current: number; total: number };
  
  // Search state
  searchResults: CodeChunk[];
  isSearching: boolean;
  
  // Actions
  indexWorkspace: (workspacePath: string, filePaths: string[]) => Promise<void>;
  indexFile: (workspacePath: string, filePath: string, content: string) => Promise<void>;
  removeFileFromIndex: (workspacePath: string, filePath: string) => Promise<void>;
  search: (workspacePath: string, query: string, limit?: number) => Promise<CodeChunk[]>;
  clearSearch: () => void;
}

export const useRAGStore = create<RAGState>((set, get) => ({
  isIndexing: false,
  indexedFiles: new Set(),
  indexingProgress: { current: 0, total: 0 },
  searchResults: [],
  isSearching: false,

  indexWorkspace: async (workspacePath: string, filePaths: string[]) => {
    set({ isIndexing: true, indexingProgress: { current: 0, total: filePaths.length } });
    
    const { invoke } = await import('@tauri-apps/api/core');
    
    try {
      for (let i = 0; i < filePaths.length; i++) {
        const filePath = filePaths[i];
        
        try {
          const content = await invoke<string>('read_file', {
            workspacePath,
            filePath,
          });
          await get().indexFile(workspacePath, filePath, content);
          
          set((state) => {
            const newIndexed = new Set(state.indexedFiles);
            newIndexed.add(filePath);
            return {
              indexedFiles: newIndexed,
              indexingProgress: { current: i + 1, total: filePaths.length },
            };
          });
        } catch (error) {
          console.error(`Failed to index file ${filePath}:`, error);
        }
      }
    } finally {
      set({ isIndexing: false });
    }
  },

  indexFile: async (workspacePath: string, filePath: string, content: string) => {
    try {
      await indexFile(workspacePath, filePath, content);
      set((state) => {
        const newIndexed = new Set(state.indexedFiles);
        newIndexed.add(filePath);
        return { indexedFiles: newIndexed };
      });
    } catch (error) {
      console.error(`Failed to index file ${filePath}:`, error);
      throw error;
    }
  },

  removeFileFromIndex: async (workspacePath: string, filePath: string) => {
    try {
      await deleteFileIndex(workspacePath, filePath);
      set((state) => {
        const newIndexed = new Set(state.indexedFiles);
        newIndexed.delete(filePath);
        return { indexedFiles: newIndexed };
      });
    } catch (error) {
      console.error(`Failed to remove file from index:`, error);
      throw error;
    }
  },

  search: async (workspacePath: string, query: string, limit: number = 10) => {
    set({ isSearching: true, searchResults: [] });
    try {
      const results = await searchCodeChunks(workspacePath, query, limit);
      set({ searchResults: results, isSearching: false });
      return results;
    } catch (error) {
      console.error('RAG search failed:', error);
      set({ isSearching: false, searchResults: [] });
      throw error;
    }
  },

  clearSearch: () => {
    set({ searchResults: [] });
  },
}));
