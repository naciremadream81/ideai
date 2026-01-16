import { z } from 'zod';

// ============================================================================
// Backend API Types (matching the blueprint requirements)
// ============================================================================

/**
 * Pairing session for connecting desktop with mobile companion
 */
export const PairingSessionSchema = z.object({
  code: z.string(),
  qrCode: z.string().optional(),
  expiresAt: z.string(),
});

export type PairingSession = z.infer<typeof PairingSessionSchema>;

/**
 * Workspace information
 */
export const WorkspaceSchema = z.object({
  id: z.string(),
  name: z.string(),
  path: z.string(),
  backendId: z.string().optional(), // Backend workspace ID
});

export type Workspace = z.infer<typeof WorkspaceSchema>;

/**
 * PatchSet metadata (matches mobile companion workflow)
 */
export const PatchSetSchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  title: z.string(),
  summary: z.string(),
  riskFlags: z.array(z.string()), // e.g., ["destructive", "large-change"]
  files: z.array(z.object({
    path: z.string(),
    unifiedDiff: z.string(),
    stats: z.object({
      additions: z.number(),
      deletions: z.number(),
    }),
    baseChecksum: z.string().optional(),
  })),
  createdAt: z.string(),
  status: z.enum(['pending', 'approved', 'rejected', 'applied']),
});

export type PatchSet = z.infer<typeof PatchSetSchema>;

/**
 * WebSocket event types
 */
export const WebSocketEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('patch.created'),
    patchId: z.string(),
    workspaceId: z.string(),
  }),
  z.object({
    type: z.literal('patch.updated'),
    patchId: z.string(),
    status: z.enum(['pending', 'approved', 'rejected', 'applied']),
  }),
  z.object({
    type: z.literal('patch.decision'),
    patchId: z.string(),
    decision: z.enum(['approve', 'reject']),
    scope: z.array(z.string()).optional(), // Optional file-level approval
  }),
  z.object({
    type: z.literal('agent.step.done'),
    stepId: z.string(),
    result: z.any(),
  }),
  z.object({
    type: z.literal('tests.failed'),
    testResults: z.array(z.any()),
  }),
  z.object({
    type: z.literal('conflict.detected'),
    patchId: z.string(),
    conflicts: z.array(z.string()),
  }),
  z.object({
    type: z.literal('connection.status'),
    connected: z.boolean(),
    deviceId: z.string().optional(),
  }),
]);

export type WebSocketEvent = z.infer<typeof WebSocketEventSchema>;

// ============================================================================
// Local Types
// ============================================================================

export interface FileNode {
  path: string;
  name: string;
  isDir: boolean;
  children?: FileNode[];
}

export interface SearchResult {
  file: string;
  line: number;
  content: string;
}

export interface SymbolInfo {
  name: string;
  kind: string;
  line: number;
  column: number;
}

export interface GitStatus {
  modified: string[];
  added: string[];
  deleted: string[];
  untracked: string[];
}

export interface EditorTab {
  id: string;
  path: string;
  content: string;
  isDirty: boolean;
  language?: string;
}

export interface TerminalSession {
  id: string;
  name: string;
  output: string[];
  currentCommand?: string;
}
