/**
 * Pairing store - manages pairing with mobile companion
 */

import { create } from 'zustand';
import { backendClient } from '../utils/backend';
import type { PairingSession } from '../types/protocol';

interface PairingState {
  session: PairingSession | null;
  isPairing: boolean;
  isPaired: boolean;
  sessionToken: string | null;
  deviceId: string | null;
  
  // Actions
  startPairing: () => Promise<void>;
  completePairing: (code: string, deviceToken: string) => Promise<void>;
  disconnect: () => void;
}

export const usePairingStore = create<PairingState>((set) => ({
  // Initial state
  session: null,
  isPairing: false,
  isPaired: false,
  sessionToken: null,
  deviceId: null,

  // Start pairing session
  startPairing: async () => {
    set({ isPairing: true });
    try {
      const session = await backendClient.startPairing();
      set({ session, isPairing: false });
    } catch (error) {
      console.error('Failed to start pairing:', error);
      set({ isPairing: false });
    }
  },

  // Complete pairing
  completePairing: async (code: string, deviceToken: string) => {
    try {
      const { sessionToken, workspaceId } = await backendClient.completePairing(code, deviceToken);
      
      // Connect WebSocket
      backendClient.connect(sessionToken);
      
      // Subscribe to patch decision events
      backendClient.on('patch.decision', (event) => {
        if (event.type === 'patch.decision') {
          // Handle patch decision from mobile
          console.log('Patch decision received:', event);
        }
      });

      set({
        isPaired: true,
        sessionToken,
        deviceId: workspaceId,
      });
    } catch (error) {
      console.error('Failed to complete pairing:', error);
    }
  },

  // Disconnect
  disconnect: () => {
    backendClient.disconnect();
    set({
      isPaired: false,
      sessionToken: null,
      deviceId: null,
      session: null,
    });
  },
}));
