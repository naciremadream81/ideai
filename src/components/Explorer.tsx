/**
 * File Explorer Component
 * Displays the workspace file tree with file operations (create, rename, delete)
 */

import { useState } from 'react';
import { useWorkspaceStore } from '../stores/workspace';
import type { FileNode } from '../types/protocol';

interface ExplorerProps {}

export default function Explorer({}: ExplorerProps) {
  const { fileTree, openFile, isLoadingTree, refreshFileTree, createFile, renameFile, deleteFile } = useWorkspaceStore();
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; path: string; isDir: boolean } | null>(null);
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [creatingItem, setCreatingItem] = useState<{ parentPath: string; isDir: boolean } | null>(null);

  const handleCreate = async (parentPath: string, isDir: boolean, name?: string) => {
    const itemName = name || newName.trim();
    if (!itemName) return;
    
    try {
      await createFile(parentPath, itemName, isDir);
      setCreatingItem(null);
      setNewName('');
      // Expand parent directory
      setExpandedPaths(new Set([...expandedPaths, parentPath]));
    } catch (error) {
      console.error('Failed to create item:', error);
      alert(`Failed to create ${isDir ? 'folder' : 'file'}: ${error}`);
    }
  };

  const toggleExpanded = (path: string) => {
    const newExpanded = new Set(expandedPaths);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedPaths(newExpanded);
  };

  const handleContextMenu = (e: React.MouseEvent, path: string, isDir: boolean) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, path, isDir });
  };

  const handleRename = async (oldPath: string) => {
    const name = prompt('Enter new name:', oldPath.split('/').pop() || '');
    if (name && name.trim() && name !== oldPath.split('/').pop()) {
      const parentPath = oldPath.split('/').slice(0, -1).join('/');
      const newPath = `${parentPath}/${name.trim()}`;
      try {
        await renameFile(oldPath, newPath);
      } catch (error) {
        alert(`Failed to rename: ${error}`);
      }
    }
    setRenamingPath(null);
  };

  const handleDelete = async (path: string, isDir: boolean) => {
    const itemType = isDir ? 'folder' : 'file';
    if (confirm(`Are you sure you want to delete this ${itemType}?\n\n${path}`)) {
      try {
        await deleteFile(path, isDir);
      } catch (error) {
        alert(`Failed to delete ${itemType}: ${error}`);
      }
    }
    setContextMenu(null);
  };

  const renderFileNode = (node: FileNode, depth: number = 0): JSX.Element => {
    const isExpanded = expandedPaths.has(node.path);
    const hasChildren = node.children && node.children.length > 0;
    const isRenaming = renamingPath === node.path;

    return (
      <div key={node.path}>
        <div
          className={`flex items-center px-2 py-1 hover:bg-ide-border cursor-pointer group ${
            depth > 0 ? 'pl-' + (depth * 4 + 8) : ''
          }`}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => {
            if (node.isDir && !isRenaming) {
              toggleExpanded(node.path);
            } else if (!node.isDir && !isRenaming) {
              openFile(node.path);
            }
          }}
          onContextMenu={(e) => handleContextMenu(e, node.path, node.isDir)}
        >
          {node.isDir && (
            <span className="mr-1 text-ide-text-dim">
              {isExpanded ? '▼' : '▶'}
            </span>
          )}
          {isRenaming ? (
            <input
              className="flex-1 text-sm bg-ide-editor border border-ide-accent px-1"
              defaultValue={node.name}
              autoFocus
              onBlur={(e) => {
                const newName = e.target.value.trim();
                if (newName && newName !== node.name) {
                  const parentPath = node.path.split('/').slice(0, -1).join('/');
                  const newPath = `${parentPath}/${newName}`;
                  renameFile(node.path, newPath).catch(err => alert(`Failed to rename: ${err}`));
                }
                setRenamingPath(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                } else if (e.key === 'Escape') {
                  setRenamingPath(null);
                }
              }}
            />
          ) : (
            <span className="text-sm">{node.name}</span>
          )}
          {!isRenaming && (
            <div className="ml-auto opacity-0 group-hover:opacity-100 flex items-center gap-1">
              {node.isDir && (
                <>
                  <button
                    className="text-xs text-ide-text-dim hover:text-ide-text px-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCreatingItem({ parentPath: node.path, isDir: false });
                    }}
                    title="New File"
                  >
                    📄
                  </button>
                  <button
                    className="text-xs text-ide-text-dim hover:text-ide-text px-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCreatingItem({ parentPath: node.path, isDir: true });
                    }}
                    title="New Folder"
                  >
                    📁
                  </button>
                </>
              )}
            </div>
          )}
        </div>
        {node.isDir && isExpanded && hasChildren && (
          <div>
            {node.children!.map((child) => renderFileNode(child, depth + 1))}
          </div>
        )}
        {creatingItem?.parentPath === node.path && (
          <div className="pl-4">
            <input
              className="w-full text-sm bg-ide-editor border border-ide-accent px-2 py-1"
              placeholder={`Enter ${creatingItem.isDir ? 'folder' : 'file'} name`}
              autoFocus
              onBlur={() => setCreatingItem(null)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const name = e.currentTarget.value.trim();
                  if (name) {
                    handleCreate(creatingItem.parentPath, creatingItem.isDir, name);
                  }
                } else if (e.key === 'Escape') {
                  setCreatingItem(null);
                  setNewName('');
                }
              }}
              onChange={(e) => setNewName(e.target.value)}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-2 border-b border-ide-border flex items-center justify-between">
        <h2 className="text-sm font-semibold">Explorer</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const workspacePath = useWorkspaceStore.getState().workspacePath;
              if (workspacePath) {
                setCreatingItem({ parentPath: workspacePath, isDir: false });
              }
            }}
            className="text-xs text-ide-text-dim hover:text-ide-text"
            title="New File"
          >
            📄
          </button>
          <button
            onClick={() => {
              const workspacePath = useWorkspaceStore.getState().workspacePath;
              if (workspacePath) {
                setCreatingItem({ parentPath: workspacePath, isDir: true });
              }
            }}
            className="text-xs text-ide-text-dim hover:text-ide-text"
            title="New Folder"
          >
            📁
          </button>
          <button
            onClick={refreshFileTree}
            className="text-xs text-ide-text-dim hover:text-ide-text"
            title="Refresh"
          >
            ↻
          </button>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto relative">
        {isLoadingTree ? (
          <div className="p-4 text-center text-ide-text-dim text-sm">Loading...</div>
        ) : fileTree.length === 0 ? (
          <div className="p-4 text-center text-ide-text-dim text-sm">No files</div>
        ) : (
          fileTree.map((node) => renderFileNode(node))
        )}

        {creatingItem && !fileTree.find(n => n.path === creatingItem.parentPath) && (
          <div className="p-2">
            <input
              className="w-full text-sm bg-ide-editor border border-ide-accent px-2 py-1"
              placeholder={`Enter ${creatingItem.isDir ? 'folder' : 'file'} name`}
              autoFocus
              onBlur={() => setCreatingItem(null)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                  handleCreate(creatingItem.parentPath, creatingItem.isDir);
                } else if (e.key === 'Escape') {
                  setCreatingItem(null);
                }
              }}
            />
          </div>
        )}
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setContextMenu(null)}
          />
          <div
            className="fixed z-20 bg-ide-sidebar border border-ide-border shadow-lg py-1"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <button
              className="block w-full text-left px-4 py-2 text-sm hover:bg-ide-border"
              onClick={() => {
                handleRename(contextMenu.path);
                setContextMenu(null);
              }}
            >
              Rename
            </button>
            {contextMenu.isDir && (
              <>
                <button
                  className="block w-full text-left px-4 py-2 text-sm hover:bg-ide-border"
                  onClick={() => {
                    setCreatingItem({ parentPath: contextMenu.path, isDir: false });
                    setContextMenu(null);
                  }}
                >
                  New File
                </button>
                <button
                  className="block w-full text-left px-4 py-2 text-sm hover:bg-ide-border"
                  onClick={() => {
                    setCreatingItem({ parentPath: contextMenu.path, isDir: true });
                    setContextMenu(null);
                  }}
                >
                  New Folder
                </button>
              </>
            )}
            <div className="border-t border-ide-border my-1" />
            <button
              className="block w-full text-left px-4 py-2 text-sm hover:bg-red-900 text-red-400"
              onClick={() => handleDelete(contextMenu.path, contextMenu.isDir)}
            >
              Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
}
