/**
 * Search Panel Component
 * Workspace content search using ripgrep with debounced input
 */

import { useState, useEffect, useRef } from 'react';
import { useWorkspaceStore } from '../stores/workspace';

interface SearchResult {
  file: string;
  line: number;
  content: string;
}

export default function Search() {
  const { workspacePath, search: searchInStore, searchResults } = useWorkspaceStore();
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Debounced search - triggers 300ms after user stops typing
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!query.trim()) {
      // Clear results when query is empty
      if (searchResults.length > 0) {
        searchInStore('');
      }
      return;
    }

    debounceTimerRef.current = setTimeout(async () => {
      if (workspacePath && query.trim()) {
        setIsSearching(true);
        try {
          await searchInStore(query);
        } catch (error) {
          console.error('Search failed:', error);
        } finally {
          setIsSearching(false);
        }
      }
    }, 300); // 300ms debounce

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query, workspacePath, searchInStore]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && query.trim()) {
      // Force immediate search on Enter
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      searchInStore(query);
    }
  };

  // Group results by file
  const groupedResults = searchResults.reduce((acc: Record<string, SearchResult[]>, result: any) => {
    if (!acc[result.file]) {
      acc[result.file] = [];
    }
    acc[result.file].push(result);
    return acc;
  }, {});

  const fileCount = Object.keys(groupedResults).length;
  const totalMatches = searchResults.length;

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-ide-border">
        <h2 className="text-sm font-semibold mb-2">Search</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search in workspace... (Ctrl+Enter to search now)"
            className="flex-1 px-3 py-2 bg-ide-editor border border-ide-border rounded text-sm text-ide-text placeholder-ide-text-dim outline-none focus:ring-2 focus:ring-ide-accent"
          />
        </div>
        {(isSearching || (query.trim() && totalMatches > 0)) && (
          <div className="mt-2 text-xs text-ide-text-dim">
            {isSearching ? (
              <span>Searching...</span>
            ) : (
              <span>
                Found {totalMatches} {totalMatches === 1 ? 'match' : 'matches'} in {fileCount}{' '}
                {fileCount === 1 ? 'file' : 'files'}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {!query.trim() ? (
          <div className="text-center text-ide-text-dim text-sm mt-8">
            Enter a search query to find matches
          </div>
        ) : isSearching ? (
          <div className="text-center text-ide-text-dim text-sm mt-8">Searching...</div>
        ) : totalMatches === 0 ? (
          <div className="text-center text-ide-text-dim text-sm mt-8">No results found</div>
        ) : (
          <div className="space-y-4">
            {Object.entries(groupedResults).map(([file, results]) => (
              <div key={file} className="border-b border-ide-border pb-3 last:border-b-0">
                <div
                  className="text-sm font-semibold text-ide-accent mb-2 cursor-pointer hover:underline"
                  onClick={() => {
                    useWorkspaceStore.getState().openFile(file);
                  }}
                >
                  {file}
                  <span className="text-xs text-ide-text-dim ml-2">
                    ({results.length} {results.length === 1 ? 'match' : 'matches'})
                  </span>
                </div>
                <div className="space-y-1 ml-4">
                  {results.map((result: SearchResult, idx: number) => (
                    <div
                      key={`${result.file}-${result.line}-${idx}`}
                      className="text-xs text-ide-text-dim hover:bg-ide-border px-2 py-1 rounded cursor-pointer"
                      onClick={() => {
                        const store = useWorkspaceStore.getState();
                        store.openFile(result.file);
                        // TODO: Scroll to line number when editor supports it
                      }}
                    >
                      <span className="text-ide-accent font-mono">{result.line}:</span>{' '}
                      <span className="text-ide-text">{result.content}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
