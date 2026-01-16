/**
 * AI Panel Component
 * Chat interface and Composer mode for AI interactions
 */

import { useState, useRef, useEffect } from 'react';
import { useAIStore } from '../stores/ai';
import { useWorkspaceStore } from '../stores/workspace';
import { parseSlashCommand, getAvailableCommands } from '../utils/ai-commands';

export default function AIPanel() {
  const {
    messages,
    isLoading,
    composerMode,
    composerPlan,
    sendMessage,
    clearChat,
    toggleComposerMode,
  } = useAIStore();
  const [input, setInput] = useState('');
  const [showCommandHint, setShowCommandHint] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const message = input.trim();
    setInput('');
    
    // Check for slash command
    const { command } = parseSlashCommand(message);
    if (command) {
      // Slash command will be handled by sendMessage
      await sendMessage(message, { hasSlashCommand: true });
    } else {
      await sendMessage(message);
    }
  };

  // Show command hints when user types "/"
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setInput(value);
    setShowCommandHint(value.startsWith('/') && value.length > 0 && value.length < 10);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full bg-ide-sidebar">
      {/* Header */}
      <div className="p-4 border-b border-ide-border flex items-center justify-between">
        <h2 className="text-sm font-semibold">AI Assistant</h2>
        <div className="flex gap-2">
          <button
            onClick={toggleComposerMode}
            className={`text-xs px-2 py-1 rounded ${
              composerMode
                ? 'bg-ide-accent text-white'
                : 'bg-ide-border text-ide-text-dim hover:text-ide-text'
            }`}
          >
            {composerMode ? 'Composer' : 'Chat'}
          </button>
          <button
            onClick={clearChat}
            className="text-xs text-ide-text-dim hover:text-ide-text"
            title="Clear chat"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Composer Plan */}
      {composerMode && composerPlan.length > 0 && (
        <div className="p-4 border-b border-ide-border bg-ide-border/50">
          <h3 className="text-xs font-semibold mb-2">Plan:</h3>
          <ol className="list-decimal list-inside space-y-1 text-xs text-ide-text-dim">
            {composerPlan.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-ide-text-dim text-sm mt-8">
            <p className="mb-2">Start a conversation with AI</p>
            <p className="text-xs">
              Ask questions about your codebase or use Composer mode for multi-step changes
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[80%] rounded-lg px-3 py-2 ${
                  message.role === 'user'
                    ? 'bg-ide-accent text-white'
                    : 'bg-ide-border text-ide-text'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                {message.citations && message.citations.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-ide-border/50">
                    <p className="text-xs font-semibold mb-1">Citations:</p>
                    {message.citations.map((cite, i) => (
                      <div key={i} className="text-xs text-ide-text-dim">
                        {cite.file}:{cite.line}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-ide-border rounded-lg px-3 py-2">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-ide-text-dim rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-ide-text-dim rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-ide-text-dim rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-ide-border relative">
        {showCommandHint && (
          <div className="absolute bottom-full left-4 right-4 mb-2 bg-ide-editor border border-ide-border rounded-lg shadow-lg z-10 max-h-48 overflow-y-auto">
            {getAvailableCommands().map(({ command, description }) => (
              <button
                key={command}
                onClick={() => {
                  setInput(`${command} `);
                  setShowCommandHint(false);
                  inputRef.current?.focus();
                }}
                className="w-full text-left px-3 py-2 hover:bg-ide-border text-sm"
              >
                <div className="font-mono text-ide-accent">{command}</div>
                <div className="text-xs text-ide-text-dim">{description}</div>
              </button>
            ))}
          </div>
        )}
        <textarea
          ref={inputRef}
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (input.startsWith('/')) setShowCommandHint(true);
          }}
          onBlur={() => {
            // Delay hiding to allow clicking on hints
            setTimeout(() => setShowCommandHint(false), 200);
          }}
          placeholder={
            composerMode 
              ? "Describe the task..." 
              : "Ask a question or use /explain, /refactor, /fix, /generate, /tests, /doc..."
          }
          className="w-full bg-ide-border rounded px-3 py-2 text-sm text-ide-text placeholder-ide-text-dim resize-none outline-none focus:ring-2 focus:ring-ide-accent"
          rows={3}
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || isLoading}
          className="mt-2 w-full px-4 py-2 bg-ide-accent hover:bg-ide-accent-hover disabled:opacity-50 disabled:cursor-not-allowed rounded text-white text-sm"
        >
          {composerMode ? 'Start Composer' : 'Send'}
        </button>
      </div>
    </div>
  );
}
