/**
 * Problems Panel Component
 * Displays diagnostics, errors, and warnings from the workspace
 */

import { useState } from 'react';

export interface Problem {
  id: string;
  file: string;
  line: number;
  column: number;
  severity: 'error' | 'warning' | 'info';
  message: string;
  source?: string; // e.g., 'TypeScript', 'ESLint'
}

interface ProblemsPanelProps {
  problems?: Problem[];
}

export default function ProblemsPanel({ problems = [] }: ProblemsPanelProps) {
  const [filter, setFilter] = useState<'all' | 'error' | 'warning' | 'info'>('all');

  const filteredProblems = problems.filter(p => 
    filter === 'all' || p.severity === filter
  );

  const errors = problems.filter(p => p.severity === 'error').length;
  const warnings = problems.filter(p => p.severity === 'warning').length;
  const infos = problems.filter(p => p.severity === 'info').length;

  const getSeverityColor = (severity: Problem['severity']) => {
    switch (severity) {
      case 'error':
        return 'text-red-400';
      case 'warning':
        return 'text-yellow-400';
      case 'info':
        return 'text-blue-400';
      default:
        return 'text-ide-text';
    }
  };

  const getSeverityIcon = (severity: Problem['severity']) => {
    switch (severity) {
      case 'error':
        return '✕';
      case 'warning':
        return '⚠';
      case 'info':
        return 'ℹ';
      default:
        return '•';
    }
  };

  return (
    <div className="flex flex-col h-full bg-ide-sidebar text-ide-text">
      {/* Header */}
      <div className="px-4 py-2 border-b border-ide-border flex items-center justify-between">
        <h3 className="text-sm font-semibold">Problems</h3>
        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setFilter('all')}
            className={`px-2 py-1 rounded ${
              filter === 'all' ? 'bg-ide-accent text-white' : 'text-ide-text-dim hover:bg-ide-border'
            }`}
          >
            All ({problems.length})
          </button>
          <button
            onClick={() => setFilter('error')}
            className={`px-2 py-1 rounded ${
              filter === 'error' ? 'bg-ide-accent text-white' : 'text-ide-text-dim hover:bg-ide-border'
            }`}
          >
            Errors ({errors})
          </button>
          <button
            onClick={() => setFilter('warning')}
            className={`px-2 py-1 rounded ${
              filter === 'warning' ? 'bg-ide-accent text-white' : 'text-ide-text-dim hover:bg-ide-border'
            }`}
          >
            Warnings ({warnings})
          </button>
          <button
            onClick={() => setFilter('info')}
            className={`px-2 py-1 rounded ${
              filter === 'info' ? 'bg-ide-accent text-white' : 'text-ide-text-dim hover:bg-ide-border'
            }`}
          >
            Info ({infos})
          </button>
        </div>
      </div>

      {/* Problems List */}
      <div className="flex-1 overflow-y-auto">
        {filteredProblems.length === 0 ? (
          <div className="p-4 text-center text-ide-text-dim text-sm">
            No {filter === 'all' ? '' : filter} problems
          </div>
        ) : (
          <div className="divide-y divide-ide-border">
            {filteredProblems.map((problem) => (
              <div
                key={problem.id}
                className="px-4 py-2 hover:bg-ide-border cursor-pointer"
                onClick={() => {
                  // TODO: Open file and navigate to line
                  console.log('Open file:', problem.file, 'Line:', problem.line);
                }}
              >
                <div className="flex items-start gap-2">
                  <span className={`text-sm ${getSeverityColor(problem.severity)}`}>
                    {getSeverityIcon(problem.severity)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium truncate">{problem.file}</span>
                      <span className="text-ide-text-dim text-xs">
                        ({problem.line}, {problem.column})
                      </span>
                    </div>
                    <div className={`text-xs mt-1 ${getSeverityColor(problem.severity)}`}>
                      {problem.message}
                    </div>
                    {problem.source && (
                      <div className="text-xs text-ide-text-dim mt-1">
                        {problem.source}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
