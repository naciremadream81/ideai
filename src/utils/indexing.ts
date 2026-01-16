/**
 * Indexing utilities for file scanning, search, and symbol extraction
 */

import { invoke } from '@tauri-apps/api/core';
import type { FileNode, SearchResult, SymbolInfo } from '../types/protocol';

/**
 * Scan files in a workspace directory
 */
export async function scanFiles(rootPath: string): Promise<FileNode[]> {
  try {
    const files = await invoke<FileNode[]>('scan_files', { rootPath });
    return files;
  } catch (error) {
    console.error('Failed to scan files:', error);
    return [];
  }
}

/**
 * Search files using ripgrep
 */
export async function searchFiles(query: string, path: string): Promise<SearchResult[]> {
  try {
    const results = await invoke<SearchResult[]>('ripgrep_search', { query, path });
    return results;
  } catch (error) {
    console.error('Ripgrep search failed:', error);
    return [];
  }
}

/**
 * Extract TypeScript symbols from a file
 */
export async function getSymbols(filePath: string): Promise<SymbolInfo[]> {
  try {
    const symbols = await invoke<SymbolInfo[]>('tsserver_symbols', { filePath });
    return symbols;
  } catch (error) {
    console.error('Failed to extract symbols:', error);
    return [];
  }
}

/**
 * Filter out sensitive files (e.g., .env, secrets)
 */
export function isSensitiveFile(path: string): boolean {
  const sensitivePatterns = [
    /\.env$/,
    /\.env\./,
    /secrets?\./i,
    /\.key$/,
    /\.pem$/,
    /\.p12$/,
    /\.pfx$/,
    /credentials?\./i,
    /\.token$/,
    /\.secret$/,
  ];

  return sensitivePatterns.some((pattern) => pattern.test(path));
}

/**
 * Redact sensitive content from text
 */
export function redactSensitiveContent(text: string): string {
  // Redact common token patterns
  const patterns = [
    /(api[_-]?key|apikey)\s*[:=]\s*['"]?([a-zA-Z0-9_-]{20,})['"]?/gi,
    /(token|secret|password)\s*[:=]\s*['"]?([a-zA-Z0-9_-]{20,})['"]?/gi,
    /(bearer\s+)([a-zA-Z0-9_-]{20,})/gi,
  ];

  let redacted = text;
  patterns.forEach((pattern) => {
    redacted = redacted.replace(pattern, (_match, key: string) => {
      return `${key}: [REDACTED]`;
    });
  });

  return redacted;
}
