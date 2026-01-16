/**
 * Git Panel Component
 * Shows git status, changed files, branches, and git operations
 */

import { useEffect, useState } from 'react';
import { useWorkspaceStore } from '../stores/workspace';
import {
  getGitStatus,
  getGitDiff,
  stageFile,
  commitChanges,
  getBranches,
  checkoutBranch,
  pullChanges,
  pushChanges,
  type GitBranch,
} from '../utils/git';

type GitTab = 'changes' | 'branches';

export default function GitPanel() {
  const { workspacePath } = useWorkspaceStore();
  const [activeTab, setActiveTab] = useState<GitTab>('changes');
  const [gitStatus, setGitStatus] = useState<any>(null);
  const [branches, setBranches] = useState<GitBranch[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [diff, setDiff] = useState<string>('');
  const [commitMessage, setCommitMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [isPushing, setIsPushing] = useState(false);

  useEffect(() => {
    if (workspacePath) {
      loadGitStatus();
      loadBranches();
    }
  }, [workspacePath]);

  const loadGitStatus = async () => {
    if (!workspacePath) return;
    setIsLoading(true);
    try {
      const status = await getGitStatus(workspacePath);
      setGitStatus(status);
    } catch (error) {
      console.error('Failed to load git status:', error);
      setGitStatus(null);
    } finally {
      setIsLoading(false);
    }
  };

  const loadBranches = async () => {
    if (!workspacePath) return;
    try {
      const branchList = await getBranches(workspacePath);
      setBranches(branchList);
    } catch (error) {
      console.error('Failed to load branches:', error);
      setBranches([]);
    }
  };

  const handleViewDiff = async (file: string) => {
    if (!workspacePath) return;
    setSelectedFile(file);
    try {
      const fileDiff = await getGitDiff(workspacePath, file);
      setDiff(fileDiff);
    } catch (error) {
      console.error('Failed to load diff:', error);
      setDiff('');
    }
  };

  const handleStage = async (file: string) => {
    if (!workspacePath) return;
    try {
      await stageFile(workspacePath, file);
      await loadGitStatus();
      setSelectedFile(null);
      setDiff('');
    } catch (error) {
      console.error('Failed to stage file:', error);
      alert(`Failed to stage file: ${error}`);
    }
  };

  const handleCommit = async () => {
    if (!workspacePath || !commitMessage.trim()) return;
    try {
      await commitChanges(workspacePath, commitMessage);
      setCommitMessage('');
      await loadGitStatus();
    } catch (error) {
      console.error('Failed to commit:', error);
      alert(`Failed to commit: ${error}`);
    }
  };

  const handleCheckout = async (branchName: string) => {
    if (!workspacePath) return;
    if (!confirm(`Switch to branch "${branchName}"?`)) return;
    try {
      await checkoutBranch(workspacePath, branchName);
      await loadBranches();
      await loadGitStatus();
    } catch (error) {
      console.error('Failed to checkout branch:', error);
      alert(`Failed to checkout branch: ${error}`);
    }
  };

  const handlePull = async () => {
    if (!workspacePath) return;
    setIsPulling(true);
    try {
      const output = await pullChanges(workspacePath);
      await loadGitStatus();
      await loadBranches();
      if (output) {
        console.log('Pull output:', output);
      }
    } catch (error) {
      console.error('Failed to pull:', error);
      alert(`Failed to pull: ${error}`);
    } finally {
      setIsPulling(false);
    }
  };

  const handlePush = async () => {
    if (!workspacePath) return;
    setIsPushing(true);
    try {
      const output = await pushChanges(workspacePath);
      if (output) {
        console.log('Push output:', output);
      }
    } catch (error) {
      console.error('Failed to push:', error);
      alert(`Failed to push: ${error}`);
    } finally {
      setIsPushing(false);
    }
  };

  if (!workspacePath) {
    return (
      <div className="flex items-center justify-center h-full text-ide-text-dim text-sm">
        No workspace open
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Tab Navigation */}
      <div className="flex items-center border-b border-ide-border">
        <button
          onClick={() => setActiveTab('changes')}
          className={`px-4 py-2 text-sm ${
            activeTab === 'changes'
              ? 'bg-ide-sidebar border-b-2 border-ide-accent'
              : 'text-ide-text-dim hover:text-ide-text'
          }`}
        >
          Changes
        </button>
        <button
          onClick={() => setActiveTab('branches')}
          className={`px-4 py-2 text-sm ${
            activeTab === 'branches'
              ? 'bg-ide-sidebar border-b-2 border-ide-accent'
              : 'text-ide-text-dim hover:text-ide-text'
          }`}
        >
          Branches
        </button>
        <div className="flex-1" />
        <div className="flex gap-1 px-2">
          <button
            onClick={handlePull}
            disabled={isPulling}
            className="px-3 py-1 text-xs bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded text-white"
            title="Pull from remote"
          >
            {isPulling ? 'Pulling...' : 'Pull'}
          </button>
          <button
            onClick={handlePush}
            disabled={isPushing}
            className="px-3 py-1 text-xs bg-green-600 hover:bg-green-700 disabled:opacity-50 rounded text-white"
            title="Push to remote"
          >
            {isPushing ? 'Pushing...' : 'Push'}
          </button>
        </div>
      </div>

      {/* Changes Tab */}
      {activeTab === 'changes' && (
        <>
          {!gitStatus ? (
            <div className="flex items-center justify-center h-full text-ide-text-dim text-sm">
              {isLoading ? 'Loading...' : 'Not a git repository'}
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto">
                {(() => {
                  const allChanged = [
                    ...gitStatus.modified,
                    ...gitStatus.added,
                    ...gitStatus.deleted,
                    ...gitStatus.untracked,
                  ];

                  return allChanged.length === 0 ? (
                    <div className="p-4 text-center text-ide-text-dim text-sm">No changes</div>
                  ) : (
                    <div className="divide-y divide-ide-border">
                      {allChanged.map((file: string) => (
                        <div
                          key={file}
                          className={`p-2 hover:bg-ide-border cursor-pointer ${
                            selectedFile === file ? 'bg-ide-border' : ''
                          }`}
                          onClick={() => handleViewDiff(file)}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm truncate">{file}</span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-xs px-2 py-1 rounded ${
                                  gitStatus.added.includes(file)
                                    ? 'bg-green-500/20 text-green-400'
                                    : gitStatus.deleted.includes(file)
                                    ? 'bg-red-500/20 text-red-400'
                                    : 'bg-yellow-500/20 text-yellow-400'
                                }`}
                              >
                                {gitStatus.added.includes(file)
                                  ? 'U'
                                  : gitStatus.deleted.includes(file)
                                  ? 'D'
                                  : 'M'}
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStage(file);
                                }}
                                className="text-xs px-2 py-1 bg-ide-accent hover:bg-ide-accent-hover rounded text-white"
                              >
                                Stage
                              </button>
                            </div>
                          </div>
                          {selectedFile === file && diff && (
                            <div className="mt-2 p-2 bg-ide-editor rounded text-xs font-mono overflow-auto max-h-48">
                              <pre className="whitespace-pre-wrap">{diff}</pre>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Commit Section */}
              <div className="border-t border-ide-border p-4 space-y-2">
                <textarea
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  placeholder="Commit message (Ctrl+Enter to commit)"
                  className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-sm text-ide-text placeholder-ide-text-dim resize-none outline-none focus:ring-2 focus:ring-ide-accent"
                  rows={3}
                  onKeyDown={(e) => {
                    if (e.ctrlKey && e.key === 'Enter') {
                      handleCommit();
                    }
                  }}
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const allChanged = [
                        ...gitStatus.modified,
                        ...gitStatus.added,
                        ...gitStatus.deleted,
                        ...gitStatus.untracked,
                      ];
                      allChanged.forEach((file) => handleStage(file));
                    }}
                    className="flex-1 px-4 py-2 bg-ide-accent hover:bg-ide-accent-hover rounded text-white text-sm"
                  >
                    Stage All
                  </button>
                  <button
                    onClick={handleCommit}
                    disabled={!commitMessage.trim()}
                    className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 rounded text-white text-sm"
                  >
                    Commit
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* Branches Tab */}
      {activeTab === 'branches' && (
        <div className="flex-1 overflow-y-auto">
          {branches.length === 0 ? (
            <div className="p-4 text-center text-ide-text-dim text-sm">
              {isLoading ? 'Loading...' : 'No branches found'}
            </div>
          ) : (
            <div className="divide-y divide-ide-border">
              {branches.map((branch) => (
                <div
                  key={branch.name}
                  className={`p-3 hover:bg-ide-border cursor-pointer ${
                    branch.is_current ? 'bg-ide-border/50' : ''
                  }`}
                  onClick={() => !branch.is_current && handleCheckout(branch.name)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {branch.is_current && (
                        <span className="text-xs text-ide-accent">●</span>
                      )}
                      <span className="text-sm font-medium">{branch.name}</span>
                    </div>
                    {!branch.is_current && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCheckout(branch.name);
                        }}
                        className="text-xs px-3 py-1 bg-ide-accent hover:bg-ide-accent-hover rounded text-white"
                      >
                        Checkout
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
