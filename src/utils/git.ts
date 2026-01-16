/**
 * Git Integration Utilities
 * Wrapper around Tauri commands for git operations
 */

import { invoke } from '@tauri-apps/api/core';

export interface GitStatus {
  modified: string[];
  added: string[];
  deleted: string[];
  untracked: string[];
}

export interface GitBranch {
  name: string;
  is_current: boolean;
}

/**
 * Get git status for a workspace
 */
export async function getGitStatus(workspacePath: string): Promise<GitStatus> {
  return await invoke<GitStatus>('git_status', { workspacePath });
}

/**
 * Get git diff for a file or entire workspace
 */
export async function getGitDiff(workspacePath: string, filePath?: string): Promise<string> {
  return await invoke<string>('git_diff', { workspacePath, filePath: filePath || null });
}

/**
 * Stage a file
 */
export async function stageFile(workspacePath: string, filePath: string): Promise<void> {
  await invoke('stage_file', { workspacePath, filePath });
}

/**
 * Commit staged changes
 */
export async function commitChanges(
  workspacePath: string,
  message: string,
  authorName?: string,
  authorEmail?: string
): Promise<string> {
  return await invoke<string>('git_commit', {
    workspacePath,
    message,
    authorName: authorName || null,
    authorEmail: authorEmail || null,
  });
}

/**
 * Get list of branches
 */
export async function getBranches(workspacePath: string): Promise<GitBranch[]> {
  return await invoke<GitBranch[]>('git_branches', { workspacePath });
}

/**
 * Switch to a branch
 */
export async function checkoutBranch(workspacePath: string, branchName: string): Promise<void> {
  await invoke('git_checkout', { workspacePath, branchName });
}

/**
 * Pull changes from remote
 */
export async function pullChanges(workspacePath: string, remote?: string): Promise<string> {
  return await invoke<string>('git_pull', { workspacePath, remote: remote || null });
}

/**
 * Push changes to remote
 */
export async function pushChanges(
  workspacePath: string,
  remote?: string,
  branch?: string
): Promise<string> {
  return await invoke<string>('git_push', {
    workspacePath,
    remote: remote || null,
    branch: branch || null,
  });
}
