/**
 * Diff Viewer Component
 * Displays unified and per-file diffs for patch review
 */

import { useState } from 'react';
import type { PatchSet } from '../types/protocol';

interface DiffViewerProps {
  patch: PatchSet;
}

export default function DiffViewer({ patch }: DiffViewerProps) {
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);

  const selectedFile = patch.files[selectedFileIndex];

  const renderDiffLines = (diff: string) => {
    const lines = diff.split('\n');
    return lines.map((line, i) => {
      let className = 'text-ide-text';
      if (line.startsWith('+')) {
        className = 'text-green-400 bg-green-500/10';
      } else if (line.startsWith('-')) {
        className = 'text-red-400 bg-red-500/10';
      } else if (line.startsWith('@@')) {
        className = 'text-ide-accent bg-ide-accent/10';
      }

      return (
        <div key={i} className={`px-2 py-0.5 font-mono text-xs ${className}`}>
          {line}
        </div>
      );
    });
  };

  return (
    <div className="space-y-2">
      {/* File Selector */}
      {patch.files.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {patch.files.map((file, index) => (
            <button
              key={index}
              onClick={() => setSelectedFileIndex(index)}
              className={`px-3 py-1 rounded text-xs whitespace-nowrap ${
                selectedFileIndex === index
                  ? 'bg-ide-accent text-white'
                  : 'bg-ide-border text-ide-text-dim hover:text-ide-text'
              }`}
            >
              {file.path.split('/').pop()}
            </button>
          ))}
        </div>
      )}

      {/* File Stats */}
      {selectedFile && (
        <div className="text-xs text-ide-text-dim">
          <span className="text-green-400">+{selectedFile.stats.additions}</span>
          {' '}
          <span className="text-red-400">-{selectedFile.stats.deletions}</span>
        </div>
      )}

      {/* Diff Content */}
      <div className="bg-ide-editor rounded border border-ide-border overflow-auto max-h-64">
        {selectedFile ? (
          <div className="p-2">{renderDiffLines(selectedFile.unifiedDiff)}</div>
        ) : (
          <div className="p-4 text-center text-ide-text-dim text-sm">No diff available</div>
        )}
      </div>
    </div>
  );
}
