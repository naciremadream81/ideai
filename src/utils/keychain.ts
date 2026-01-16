/**
 * Keychain/Secret Storage Utilities
 * Wrapper around Tauri commands for secure OS keychain access
 */

import { invoke } from '@tauri-apps/api/core';

const SERVICE_NAME = 'cursor-desktop-ide';

/**
 * Store a secret in the OS keychain
 */
export async function storeSecret(key: string, value: string): Promise<void> {
  try {
    await invoke('store_secret', {
      service: SERVICE_NAME,
      key,
      value,
    });
  } catch (error) {
    console.error(`Failed to store secret ${key}:`, error);
    throw error;
  }
}

/**
 * Retrieve a secret from the OS keychain
 */
export async function getSecret(key: string): Promise<string | null> {
  try {
    const value = await invoke<string>('get_secret', {
      service: SERVICE_NAME,
      key,
    });
    return value;
  } catch (error) {
    // Key not found is expected in some cases
    if (String(error).includes('not found') || String(error).includes('No password')) {
      return null;
    }
    console.error(`Failed to retrieve secret ${key}:`, error);
    throw error;
  }
}

/**
 * Delete a secret from the OS keychain
 */
export async function deleteSecret(key: string): Promise<void> {
  try {
    await invoke('delete_secret', {
      service: SERVICE_NAME,
      key,
    });
  } catch (error) {
    // Ignore if key doesn't exist
    if (!String(error).includes('not found') && !String(error).includes('No password')) {
      console.error(`Failed to delete secret ${key}:`, error);
      throw error;
    }
  }
}

/**
 * Key names for API keys
 */
export const KEY_NAMES = {
  OPENAI_API_KEY: 'openai_api_key',
  CUSTOM_API_KEY: 'custom_api_key',
  BACKEND_API_KEY: 'backend_api_key',
} as const;
