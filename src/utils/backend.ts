/**
 * Backend API Client
 * 
 * This module provides a client for communicating with the backend API.
 * Currently implements mock/stub functionality that can be easily swapped
 * for real API calls when the backend is ready.
 * 
 * Backend endpoints (from blueprint):
 * - POST /pair/start - Create pairing code
 * - GET /workspaces - List workspaces
 * - GET /workspaces/{id}/tree - Get workspace file tree
 * - GET /workspaces/{id}/file?path=... - Get file content
 * - GET /workspaces/{id}/patches?status=pending - Get pending patches
 * - POST /workspaces/{id}/patches/{patchId}/decision - Approve/reject patch
 */

import axios, { AxiosInstance } from 'axios';
import { io, Socket } from 'socket.io-client';
import type { PairingSession, Workspace, PatchSet, WebSocketEvent } from '../types/protocol';

// Configuration: Set your backend URL here
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3000';

class BackendClient {
  private api: AxiosInstance;
  private ws: Socket | null = null;
  private wsListeners: Map<string, Set<(event: WebSocketEvent) => void>> = new Map();

  constructor() {
    this.api = axios.create({
      baseURL: BACKEND_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add auth token interceptor if needed
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
  }

  // ============================================================================
  // Pairing & Authentication
  // ============================================================================

  /**
   * Start a pairing session and get a pairing code/QR
   */
  async startPairing(): Promise<PairingSession> {
    try {
      const response = await this.api.post<PairingSession>('/pair/start');
      return response.data;
    } catch (error) {
      // Mock implementation for development
      console.warn('Backend not available, using mock pairing session');
      return {
        code: Math.random().toString(36).substring(2, 8).toUpperCase(),
        qrCode: undefined,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      };
    }
  }

  /**
   * Complete pairing with a device token
   */
  async completePairing(code: string, deviceToken: string): Promise<{ sessionToken: string; workspaceId: string }> {
    try {
      const response = await this.api.post('/pair/complete', { code, deviceToken });
      return response.data;
    } catch (error) {
      // Mock implementation
      console.warn('Backend not available, using mock session');
      return {
        sessionToken: 'mock-session-token',
        workspaceId: 'mock-workspace-id',
      };
    }
  }

  // ============================================================================
  // Workspace Management
  // ============================================================================

  /**
   * List all workspaces
   */
  async getWorkspaces(): Promise<Workspace[]> {
    try {
      const response = await this.api.get<Workspace[]>('/workspaces');
      return response.data;
    } catch (error) {
      // Mock implementation
      return [];
    }
  }

  /**
   * Get workspace file tree
   */
  async getWorkspaceTree(workspaceId: string): Promise<any> {
    try {
      const response = await this.api.get(`/workspaces/${workspaceId}/tree`);
      return response.data;
    } catch (error) {
      // Mock implementation
      return { files: [] };
    }
  }

  /**
   * Get file content from backend
   */
  async getFile(workspaceId: string, path: string): Promise<string> {
    try {
      const response = await this.api.get(`/workspaces/${workspaceId}/file`, {
        params: { path },
      });
      return response.data.content;
    } catch (error) {
      throw new Error(`Failed to fetch file: ${path}`);
    }
  }

  /**
   * Register or map a local workspace to backend
   */
  async registerWorkspace(localPath: string, name: string): Promise<Workspace> {
    try {
      const response = await this.api.post<Workspace>('/workspaces', {
        path: localPath,
        name,
      });
      return response.data;
    } catch (error) {
      // Mock implementation
      return {
        id: `workspace-${Date.now()}`,
        name,
        path: localPath,
        backendId: `backend-${Date.now()}`,
      };
    }
  }

  // ============================================================================
  // Patch Management
  // ============================================================================

  /**
   * Get pending patches for a workspace
   */
  async getPendingPatches(workspaceId: string): Promise<PatchSet[]> {
    try {
      const response = await this.api.get<PatchSet[]>(`/workspaces/${workspaceId}/patches`, {
        params: { status: 'pending' },
      });
      return response.data;
    } catch (error) {
      // Mock implementation
      return [];
    }
  }

  /**
   * Create a new patch set
   */
  async createPatchSet(workspaceId: string, patchSet: Omit<PatchSet, 'id' | 'createdAt' | 'status'>): Promise<PatchSet> {
    try {
      const response = await this.api.post<PatchSet>(`/workspaces/${workspaceId}/patches`, patchSet);
      return response.data;
    } catch (error) {
      // Mock implementation
      return {
        ...patchSet,
        id: `patch-${Date.now()}`,
        createdAt: new Date().toISOString(),
        status: 'pending',
      };
    }
  }

  /**
   * Submit patch decision (approve/reject)
   */
  async submitPatchDecision(
    workspaceId: string,
    patchId: string,
    decision: 'approve' | 'reject',
    scope?: string[]
  ): Promise<void> {
    try {
      await this.api.post(`/workspaces/${workspaceId}/patches/${patchId}/decision`, {
        decision,
        scope,
      });
    } catch (error) {
      console.warn('Backend not available, decision not submitted');
    }
  }

  /**
   * Update patch status after applying locally
   */
  async updatePatchStatus(workspaceId: string, patchId: string, status: PatchSet['status']): Promise<void> {
    try {
      await this.api.patch(`/workspaces/${workspaceId}/patches/${patchId}`, { status });
    } catch (error) {
      console.warn('Backend not available, status not updated');
    }
  }

  // ============================================================================
  // WebSocket Connection
  // ============================================================================

  /**
   * Connect to WebSocket for realtime events
   */
  connect(sessionToken: string): void {
    if (this.ws?.connected) {
      return;
    }

    this.ws = io(WS_URL, {
      auth: {
        token: sessionToken,
      },
      transports: ['websocket'],
    });

    this.ws.on('connect', () => {
      console.log('WebSocket connected');
      this.emit('connection.status', { connected: true });
    });

    this.ws.on('disconnect', () => {
      console.log('WebSocket disconnected');
      this.emit('connection.status', { connected: false });
    });

    this.ws.on('event', (event: WebSocketEvent) => {
      this.handleEvent(event);
    });
  }

  /**
   * Disconnect WebSocket
   */
  disconnect(): void {
    if (this.ws) {
      this.ws.disconnect();
      this.ws = null;
    }
  }

  /**
   * Subscribe to WebSocket events
   */
  on(eventType: string, callback: (event: WebSocketEvent) => void): () => void {
    if (!this.wsListeners.has(eventType)) {
      this.wsListeners.set(eventType, new Set());
    }
    this.wsListeners.get(eventType)!.add(callback);

    // Return unsubscribe function
    return () => {
      this.wsListeners.get(eventType)?.delete(callback);
    };
  }

  /**
   * Emit an event to backend
   */
  emit(eventType: string, data: any): void {
    if (this.ws?.connected) {
      this.ws.emit('event', { type: eventType, ...data });
    }
  }

  /**
   * Handle incoming WebSocket events
   */
  private handleEvent(event: WebSocketEvent): void {
    // Notify all listeners for this event type
    const listeners = this.wsListeners.get(event.type);
    if (listeners) {
      listeners.forEach((callback) => callback(event));
    }

    // Also notify wildcard listeners
    const wildcardListeners = this.wsListeners.get('*');
    if (wildcardListeners) {
      wildcardListeners.forEach((callback) => callback(event));
    }
  }
}

// Export singleton instance
export const backendClient = new BackendClient();
