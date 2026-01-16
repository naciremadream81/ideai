/**
 * Output Panel Component
 * Displays build output, logs, and task results
 */

import { useState, useEffect, useRef } from 'react';

interface OutputLine {
  id: string;
  timestamp: Date;
  level: 'info' | 'warning' | 'error' | 'success';
  source?: string;
  message: string;
}

interface OutputPanelProps {
  lines?: OutputLine[];
  onClear?: () => void;
}

export default function OutputPanel({ lines: externalLines, onClear }: OutputPanelProps) {
  const [lines, setLines] = useState<OutputLine[]>(externalLines || []);
  const [filter, setFilter] = useState<'all' | 'info' | 'warning' | 'error' | 'success'>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (externalLines) {
      setLines(externalLines);
    }
  }, [externalLines]);

  useEffect(() => {
    // Auto-scroll to bottom
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [lines]);

  const filteredLines = lines.filter(l => 
    filter === 'all' || l.level === filter
  );

  const getLevelColor = (level: OutputLine['level']) => {
    switch (level) {
      case 'error':
        return 'text-red-400';
      case 'warning':
        return 'text-yellow-400';
      case 'success':
        return 'text-green-400';
      case 'info':
      default:
        return 'text-ide-text';
    }
  };

  const addLine = (level: OutputLine['level'], message: string, source?: string) => {
    setLines(prev => [...prev, {
      id: `output-${Date.now()}-${Math.random()}`,
      timestamp: new Date(),
      level,
      source,
      message,
    }]);
  };

  // Expose addLine for external use
  useEffect(() => {
    (window as any).__addOutputLine = addLine;
    return () => {
      delete (window as any).__addOutputLine;
    };
  }, []);

  return (
    <div className="flex flex-col h-full bg-ide-sidebar text-ide-text font-mono text-sm">
      {/* Header */}
      <div className="px-4 py-2 border-b border-ide-border flex items-center justify-between">
        <h3 className="text-sm font-semibold">Output</h3>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-xs">
            <button
              onClick={() => setFilter('all')}
              className={`px-2 py-1 rounded ${
                filter === 'all' ? 'bg-ide-accent text-white' : 'text-ide-text-dim hover:bg-ide-border'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('info')}
              className={`px-2 py-1 rounded ${
                filter === 'info' ? 'bg-ide-accent text-white' : 'text-ide-text-dim hover:bg-ide-border'
              }`}
            >
              Info
            </button>
            <button
              onClick={() => setFilter('warning')}
              className={`px-2 py-1 rounded ${
                filter === 'warning' ? 'bg-ide-accent text-white' : 'text-ide-text-dim hover:bg-ide-border'
              }`}
            >
              Warning
            </button>
            <button
              onClick={() => setFilter('error')}
              className={`px-2 py-1 rounded ${
                filter === 'error' ? 'bg-ide-accent text-white' : 'text-ide-text-dim hover:bg-ide-border'
              }`}
            >
              Error
            </button>
          </div>
          {onClear && (
            <button
              onClick={onClear}
              className="text-xs text-ide-text-dim hover:text-ide-text px-2 py-1"
              title="Clear Output"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Output Content */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-4 space-y-1"
      >
        {filteredLines.length === 0 ? (
          <div className="text-ide-text-dim text-xs">
            No output
          </div>
        ) : (
          filteredLines.map((line) => (
            <div
              key={line.id}
              className={`whitespace-pre-wrap ${getLevelColor(line.level)}`}
            >
              {line.source && (
                <span className="text-ide-text-dim">[{line.source}] </span>
              )}
              {line.message}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
