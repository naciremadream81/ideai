/**
 * Settings Panel Component
 * Configuration UI for editor, AI provider, and app settings
 */

import { useState, useEffect } from 'react';
import { useSettingsStore } from '../stores/settings';
import { storeSecret, getSecret, KEY_NAMES } from '../utils/keychain';

type SettingsTab = 'editor' | 'ai' | 'terminal' | 'advanced';

export default function Settings() {
  const { editor, ai, setEditorSettings, setAIConfig } = useSettingsStore();
  const [activeTab, setActiveTab] = useState<SettingsTab>('editor');
  const [apiKeys, setApiKeys] = useState({
    openai: '',
    custom: '',
  });
  const [keysLoaded, setKeysLoaded] = useState(false);

  // Load API keys from keychain on mount
  useEffect(() => {
    const loadKeys = async () => {
      try {
        const openaiKey = await getSecret(KEY_NAMES.OPENAI_API_KEY);
        const customKey = await getSecret(KEY_NAMES.CUSTOM_API_KEY);
        setApiKeys({
          openai: openaiKey || '',
          custom: customKey || '',
        });
        setKeysLoaded(true);
      } catch (error) {
        console.error('Failed to load API keys from keychain:', error);
        setKeysLoaded(true);
      }
    };
    loadKeys();
  }, []);

  const handleApiKeyChange = async (provider: 'openai' | 'custom', value: string) => {
    setApiKeys(prev => ({ ...prev, [provider]: value }));
    
    // Save to keychain
    try {
      const keyName = provider === 'openai' ? KEY_NAMES.OPENAI_API_KEY : KEY_NAMES.CUSTOM_API_KEY;
      if (value.trim()) {
        await storeSecret(keyName, value);
      } else {
        // Clear from keychain if empty
        const { deleteSecret } = await import('../utils/keychain');
        await deleteSecret(keyName);
      }
    } catch (error) {
      console.error(`Failed to save ${provider} API key:`, error);
    }
  };

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'editor', label: 'Editor' },
    { id: 'ai', label: 'AI' },
    { id: 'terminal', label: 'Terminal' },
    { id: 'advanced', label: 'Advanced' },
  ];

  return (
    <div className="flex h-full bg-ide-sidebar">
      {/* Tab Navigation */}
      <div className="w-48 border-r border-ide-border p-4">
        <h2 className="text-sm font-semibold mb-4">Settings</h2>
        <div className="space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full text-left px-3 py-2 rounded text-sm ${
                activeTab === tab.id
                  ? 'bg-ide-accent text-white'
                  : 'text-ide-text-dim hover:bg-ide-border hover:text-ide-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {activeTab === 'editor' && (
          <div className="space-y-6 max-w-2xl">
            <h3 className="text-lg font-semibold">Editor Settings</h3>

            <div>
              <label className="block text-sm font-medium mb-2">Font Size</label>
              <input
                type="number"
                value={editor.fontSize}
                onChange={(e) =>
                  setEditorSettings({ fontSize: parseInt(e.target.value) || 14 })
                }
                min="8"
                max="48"
                className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Font Family</label>
              <input
                type="text"
                value={editor.fontFamily}
                onChange={(e) => setEditorSettings({ fontFamily: e.target.value })}
                className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Tab Size</label>
              <select
                value={editor.tabSize}
                onChange={(e) => setEditorSettings({ tabSize: parseInt(e.target.value) })}
                className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text"
              >
                <option value="2">2 spaces</option>
                <option value="4">4 spaces</option>
                <option value="8">8 spaces</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-medium mb-1">Word Wrap</label>
                <p className="text-xs text-ide-text-dim">Wrap long lines</p>
              </div>
              <input
                type="checkbox"
                checked={editor.wordWrap}
                onChange={(e) => setEditorSettings({ wordWrap: e.target.checked })}
                className="w-4 h-4"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-medium mb-1">Minimap</label>
                <p className="text-xs text-ide-text-dim">Show code minimap</p>
              </div>
              <input
                type="checkbox"
                checked={editor.minimap}
                onChange={(e) => setEditorSettings({ minimap: e.target.checked })}
                className="w-4 h-4"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Theme</label>
              <select
                value={editor.theme}
                onChange={(e) =>
                  setEditorSettings({ theme: e.target.value as 'dark' | 'light' })
                }
                className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text"
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Auto Save</label>
              <select
                value={editor.autoSave}
                onChange={(e) =>
                  setEditorSettings({ autoSave: e.target.value as 'off' | 'afterDelay' | 'onFocusChange' | 'onWindowChange' })
                }
                className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text"
              >
                <option value="off">Off</option>
                <option value="afterDelay">After Delay</option>
                <option value="onFocusChange">On Focus Change</option>
                <option value="onWindowChange">On Window Change</option>
              </select>
              <p className="text-xs text-ide-text-dim mt-1">
                {editor.autoSave === 'off' && 'Manual save (Ctrl/Cmd+S)'}
                {editor.autoSave === 'afterDelay' && `Saves ${editor.autoSaveDelay}ms after last edit`}
                {editor.autoSave === 'onFocusChange' && 'Saves when editor loses focus'}
                {editor.autoSave === 'onWindowChange' && 'Saves when switching tabs'}
              </p>
              {editor.autoSave === 'afterDelay' && (
                <div className="mt-2">
                  <label className="block text-xs text-ide-text-dim mb-1">Delay (ms)</label>
                  <input
                    type="number"
                    min="100"
                    max="10000"
                    step="100"
                    value={editor.autoSaveDelay}
                    onChange={(e) => setEditorSettings({ autoSaveDelay: parseInt(e.target.value) || 1000 })}
                    className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text text-sm"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="space-y-6 max-w-2xl">
            <h3 className="text-lg font-semibold">AI Configuration</h3>

            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-medium mb-1">Enable AI</label>
                <p className="text-xs text-ide-text-dim">Enable AI features</p>
              </div>
              <input
                type="checkbox"
                checked={ai.enabled}
                onChange={(e) => setAIConfig({ enabled: e.target.checked })}
                className="w-4 h-4"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Provider</label>
              <select
                value={ai.provider}
                onChange={(e) =>
                  setAIConfig({
                    provider: e.target.value as 'ollama' | 'openai' | 'custom',
                  })
                }
                className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text"
              >
                <option value="ollama">Ollama (Local)</option>
                <option value="openai">OpenAI</option>
                <option value="custom">Custom API</option>
              </select>
            </div>

            {ai.provider === 'ollama' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2">Ollama URL</label>
                  <input
                    type="text"
                    value={ai.ollamaUrl}
                    onChange={(e) => setAIConfig({ ollamaUrl: e.target.value })}
                    placeholder="http://localhost:11434"
                    className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Model</label>
                  <input
                    type="text"
                    value={ai.ollamaModel}
                    onChange={(e) => setAIConfig({ ollamaModel: e.target.value })}
                    placeholder="llama3"
                    className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text"
                  />
                </div>
              </>
            )}

            {ai.provider === 'openai' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    OpenAI API Key
                    <span className="ml-2 text-xs text-green-400">(stored securely in OS keychain)</span>
                  </label>
                  <input
                    type="password"
                    value={apiKeys.openai}
                    onChange={(e) => handleApiKeyChange('openai', e.target.value)}
                    placeholder={keysLoaded ? (apiKeys.openai ? '••••••••' : 'Enter API key...') : 'Loading...'}
                    disabled={!keysLoaded}
                    className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text disabled:opacity-50"
                  />
                  <p className="text-xs text-ide-text-dim mt-1">
                    Your API key is stored securely in your operating system's keychain
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Model</label>
                  <input
                    type="text"
                    value={ai.model}
                    onChange={(e) => setAIConfig({ model: e.target.value })}
                    placeholder="gpt-4"
                    className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text"
                  />
                </div>
              </>
            )}

            {ai.provider === 'custom' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2">API URL</label>
                  <input
                    type="text"
                    value={ai.customUrl}
                    onChange={(e) => setAIConfig({ customUrl: e.target.value })}
                    placeholder="https://api.example.com/v1"
                    className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    API Key
                    <span className="ml-2 text-xs text-green-400">(stored securely in OS keychain)</span>
                  </label>
                  <input
                    type="password"
                    value={apiKeys.custom}
                    onChange={(e) => handleApiKeyChange('custom', e.target.value)}
                    placeholder={keysLoaded ? (apiKeys.custom ? '••••••••' : 'Enter API key...') : 'Loading...'}
                    disabled={!keysLoaded}
                    className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text disabled:opacity-50"
                  />
                  <p className="text-xs text-ide-text-dim mt-1">
                    Your API key is stored securely in your operating system's keychain
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Model</label>
                  <input
                    type="text"
                    value={ai.model}
                    onChange={(e) => setAIConfig({ model: e.target.value })}
                    className="w-full px-3 py-2 bg-ide-editor border border-ide-border rounded text-ide-text"
                  />
                </div>
              </>
            )}

            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-medium mb-1">Auto-run Terminal Commands</label>
                <p className="text-xs text-ide-text-dim">
                  Allow AI to automatically run terminal commands (requires confirmation per command)
                </p>
              </div>
              <input
                type="checkbox"
                checked={ai.autoRunTerminal}
                onChange={(e) => setAIConfig({ autoRunTerminal: e.target.checked })}
                className="w-4 h-4"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-medium mb-1">Auto-apply Patches</label>
                <p className="text-xs text-ide-text-dim">
                  Automatically apply approved patches (you can still review before applying)
                </p>
              </div>
              <input
                type="checkbox"
                checked={ai.autoApplyPatches}
                onChange={(e) => setAIConfig({ autoApplyPatches: e.target.checked })}
                className="w-4 h-4"
              />
            </div>
          </div>
        )}

        {activeTab === 'terminal' && (
          <div className="space-y-6 max-w-2xl">
            <h3 className="text-lg font-semibold">Terminal Settings</h3>
            <p className="text-ide-text-dim">Terminal settings coming soon...</p>
          </div>
        )}

        {activeTab === 'advanced' && (
          <div className="space-y-6 max-w-2xl">
            <h3 className="text-lg font-semibold">Advanced Settings</h3>
            <p className="text-ide-text-dim">Advanced settings coming soon...</p>
          </div>
        )}
      </div>
    </div>
  );
}
