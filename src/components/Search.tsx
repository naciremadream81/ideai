/**
 * Search Panel Component
 * Workspace content search using ripgrep
 */

import { useState } from 'react';
import { useWorkspaceStore } from '../stores/workspace';
import { searchFiles } from '../utils/indexing';

export default function Search() {
  const { workspacePath, search: searchInStore, searchResults } = useWorkspaceStore();
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async () => {
    if (!query.trim() || !workspacePath) return;
    
    setIsSearching(true);
    await searchInStore(query);
    setIsSearching(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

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
            placeholder="Search in workspace..."
            className="flex-1 px-3 py-2 bg-ide-editor border border-ide-border rounded text-sm text-ide-text placeholder-ide-text-dim outline-none focus:ring-2 focus:ring-ide-accent"
          />
          <button
            onClick={handleSearch}
            disabled={isSearching || !query.trim()}
            className="px-4 py-2 bg-ide-accent hover:bg-ide-accent-hover disabled:opacity-50 rounded text-white text-sm"
          >
            {isSearching ? '...' : 'Search'}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {searchResults.length === 0 ? (
          <div className="text-center text-ide-text-dim text-sm mt-8">
            {query ? 'No results found' : 'Enter a search query to find matches'}
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(
              searchResults.reduce((acc: Record<string, typeof searchResults>, result: any) => {
                if (!acc[result.file]) acc[result.file] = [];
                acc[result.file].push(result);
                return acc;
              }, {})
            ).map(([file, results]) => (
              <div key={file}>
                <div className="text-xs font-semibold text-ide-accent mb-1">{file}</div>
                <div className="space-y-1">
                  {(results as any[]).map((result: any, idx: number) => (
                    <div
                      key={idx}
                      className="text-xs text-ide-text-dim hover:bg-ide-border px-2 py-1 rounded cursor-pointer"
                      onClick={() => {
                        // Open file at line
                        useWorkspaceStore.getState().openFile(file);
                      }}
                    >
                      <span className="text-ide-accent">{result.line}:</span> {result.content}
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
