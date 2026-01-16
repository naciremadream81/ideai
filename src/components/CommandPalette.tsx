/**
 * Command Palette Component
 * VS Code-style command palette (Ctrl/Cmd+P)
 */

import { useEffect, useState, useRef } from 'react';
import { useSettingsStore } from '../stores/settings';
import { useWorkspaceStore } from '../stores/workspace';
import { searchFiles, type FileSearchResult } from '../utils/file-search';

interface Command {
  id: string;
  label: string;
  category: string;
  action: () => void;
}

type PaletteMode = 'commands' | 'files';

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mode, setMode] = useState<PaletteMode>('commands');
  const inputRef = useRef<HTMLInputElement>(null);
  const { setEditorSettings } = useSettingsStore();
  const editor = useSettingsStore((state: { editor: any }) => state.editor);
  const { allFilePaths, openFile } = useWorkspaceStore();

  // Keyboard shortcut: Ctrl/Cmd+P
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        setQuery('');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      setQuery('');
      setMode('commands');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const maxIndex = mode === 'commands' 
          ? filteredCommands.length - 1 
          : fileSearchResults.length - 1;
        setSelectedIndex((prev) => Math.min(prev + 1, maxIndex));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (mode === 'commands' && filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].action();
        } else if (mode === 'files' && fileSearchResults[selectedIndex]) {
          openFile(fileSearchResults[selectedIndex].path);
          setIsOpen(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, mode]);

  // File search results
  const fileSearchResults = query.trim()
    ? searchFiles(query, allFilePaths, 20)
    : [];
  
  // Determine mode: if query starts with '>' or has file results, show files
  const displayMode: PaletteMode = query.trim() && fileSearchResults.length > 0 
    ? 'files' 
    : 'commands';

  // Build commands
  const commands: Command[] = [
    // File operations
    {
      id: 'file.new',
      label: 'New File',
      category: 'File',
      action: () => {
        console.log('New file');
        setIsOpen(false);
      },
    },
    {
      id: 'file.save',
      label: 'Save',
      category: 'File',
      action: () => {
        console.log('Save');
        setIsOpen(false);
      },
    },
    // Settings
    {
      id: 'settings.open',
      label: 'Open Settings',
      category: 'Preferences',
      action: () => {
        // Trigger settings modal - we'll need to pass a callback or use a store
        window.dispatchEvent(new CustomEvent('open-settings'));
        setIsOpen(false);
      },
    },
    {
      id: 'theme.toggle',
      label: 'Toggle Theme',
      category: 'Preferences',
      action: () => {
        setEditorSettings({
          theme: editor.theme === 'dark' ? 'light' : 'dark',
        });
        setIsOpen(false);
      },
    },
    // Terminal
    {
      id: 'terminal.new',
      label: 'New Terminal',
      category: 'Terminal',
      action: () => {
        console.log('New terminal');
        setIsOpen(false);
      },
    },
  ];

  const filteredCommands = commands.filter(
    (cmd) =>
      cmd.label.toLowerCase().includes(query.toLowerCase()) ||
      cmd.category.toLowerCase().includes(query.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-start justify-center pt-32 z-50"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-ide-sidebar border border-ide-border rounded-lg shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedIndex(0);
          }}
          placeholder="Type a command name..."
          className="w-full px-4 py-3 bg-ide-editor border-b border-ide-border text-ide-text placeholder-ide-text-dim outline-none rounded-t-lg"
        />
        <div className="max-h-96 overflow-y-auto">
          {filteredCommands.length === 0 ? (
            <div className="p-4 text-center text-ide-text-dim text-sm">
              No commands found
            </div>
          ) : (
            <div className="py-2">
              {filteredCommands.map((cmd, idx) => (
                <div
                  key={cmd.id}
                  className={`px-4 py-2 cursor-pointer flex items-center justify-between ${
                    idx === selectedIndex ? 'bg-ide-accent text-white' : 'hover:bg-ide-border'
                  }`}
                  onClick={() => {
                    cmd.action();
                  }}
                >
                  <div>
                    <div className="text-sm">{cmd.label}</div>
                    <div
                      className={`text-xs ${
                        idx === selectedIndex ? 'text-white/70' : 'text-ide-text-dim'
                      }`}
                    >
                      {cmd.category}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
