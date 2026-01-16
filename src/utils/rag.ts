/**
 * RAG (Retrieval Augmented Generation) Utilities
 * Frontend wrapper for RAG indexing and search operations
 */

import { invoke } from '@tauri-apps/api/core';
import { useSettingsStore } from '../stores/settings';

export interface CodeChunk {
  id: string;
  file_path: string;
  content: string;
  start_line: number;
  end_line: number;
  similarity?: number;
}

/**
 * Index a code chunk with embeddings
 */
export async function indexCodeChunk(
  workspacePath: string,
  filePath: string,
  content: string,
  startLine: number,
  endLine: number
): Promise<void> {
  const { ai } = useSettingsStore.getState();
  
  if (ai.provider !== 'ollama') {
    throw new Error('RAG indexing currently only supports Ollama');
  }

  await invoke('index_code_chunk', {
    workspacePath,
    filePath,
    content,
    startLine,
    endLine,
    ollamaUrl: ai.ollamaUrl,
    model: ai.ollamaModel,
  });
}

/**
 * Search for similar code chunks using semantic search
 */
export async function searchCodeChunks(
  workspacePath: string,
  query: string,
  limit: number = 10
): Promise<CodeChunk[]> {
  const { ai } = useSettingsStore.getState();
  
  if (ai.provider !== 'ollama') {
    throw new Error('RAG search currently only supports Ollama');
  }

  return await invoke<CodeChunk[]>('search_code_chunks', {
    workspacePath,
    query,
    ollamaUrl: ai.ollamaUrl,
    model: ai.ollamaModel,
    limit,
  });
}

/**
 * Delete all indexed chunks for a file
 */
export async function deleteFileIndex(
  workspacePath: string,
  filePath: string
): Promise<void> {
  await invoke('delete_file_index', {
    workspacePath,
    filePath,
  });
}

/**
 * Index an entire file by chunking it
 */
export async function indexFile(
  workspacePath: string,
  filePath: string,
  content: string,
  chunkSize: number = 100 // Lines per chunk
): Promise<void> {
  const lines = content.split('\n');
  const chunks: Array<{ start: number; end: number; content: string }> = [];

  // Create overlapping chunks
  for (let i = 0; i < lines.length; i += chunkSize) {
    const start = i + 1; // 1-indexed line numbers
    const end = Math.min(i + chunkSize, lines.length);
    const chunkContent = lines.slice(i, end).join('\n');
    
    if (chunkContent.trim()) {
      chunks.push({
        start,
        end,
        content: chunkContent,
      });
    }
  }

  // Index each chunk
  for (const chunk of chunks) {
    try {
      await indexCodeChunk(
        workspacePath,
        filePath,
        chunk.content,
        chunk.start,
        chunk.end
      );
    } catch (error) {
      console.error(`Failed to index chunk ${chunk.start}-${chunk.end} of ${filePath}:`, error);
    }
  }
}
