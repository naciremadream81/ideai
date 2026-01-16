# Cursor-little-big-brother

A Cursor-like desktop IDE built with Tauri v2, React 18, TypeScript, and Monaco Editor. This is a personal-use IDE designed to match Cursor's core functionality while being lightweight and extensible.

**Project Name**: `cursor-little-big-brother`  
**Version**: 0.1.0 (MVP Phase 1)

A Cursor-like desktop IDE built with Tauri v2, React 18, TypeScript, and Monaco Editor. Integrates with a backend API for mobile companion pairing, realtime events, patch approvals, and file synchronization.

## Features

### ✅ Implemented (Phase 1 MVP) - **COMPLETE!**
- **Split Editor**: Horizontal and vertical split views with resizable panels
- **File Explorer**: Browse workspace files with tree view + create/rename/delete operations
- **Monaco Editor**: Full-featured code editor with tabs, syntax highlighting, multi-file editing
- **Terminal**: Multi-terminal tabs with zsh/bash support, command history, built-in commands
- **Git Integration**: Full Git support - status, diff, stage, commit, branch switching, pull/push
- **AI Panel**: Chat interface with slash commands (/explain, /refactor, /fix, /generate, /tests, /doc)
- **RAG Indexing**: SQLite vector store + Ollama embeddings for semantic codebase search
- **Patch System**: Review and apply patches with diff viewer + auto-apply mode
- **Native Keychain**: Secure OS keychain integration for API keys (macOS/Linux/Windows)
- **Plugin System**: Plugin loader with API (commands, panels, status bar items) + example plugin
- **Project Settings**: `.clbb.json` and `.clbbignore` support for workspace-specific config
- **Settings**: Comprehensive settings page for editor, AI, terminal, and app preferences
- **Command Palette**: VS Code-style command palette (Ctrl/Cmd+P)
- **Status Bar**: Bottom status bar showing workspace info
- **Problems/Output Panels**: Tabbed interface for diagnostics and build output
- **Sidebar Navigation**: Explorer, Search, Git, Extensions panels

### 📋 Planned (Phases 2-6)
- **AI Backend Integration**: Real streaming responses from Ollama/OpenAI APIs
- **Real Patch Generation**: Actual diff generation from AI responses
- **VS Code Extension Loading**: Attempt to load actual VS Code extensions
- **Enhanced Terminal**: Full PTY integration with proper terminal emulation
- **Performance Optimization**: Optimize RAG indexing for large codebases
- **Testing**: Unit and integration tests

See [FEATURE_CHECKLIST.md](./FEATURE_CHECKLIST.md) for detailed status.

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + TailwindCSS
- **Desktop Framework**: Tauri v2
- **Editor**: Monaco Editor
- **State Management**: Zustand
- **Backend**: REST API + WebSocket (Socket.IO)

## Prerequisites

Before you begin, ensure you have the following installed:

1. **Rust** (latest stable version)
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```

2. **Node.js** (v18 or higher) and **Yarn** or **npm**
   ```bash
   # Install Node.js from https://nodejs.org/
   # Then install Yarn:
   npm install -g yarn
   ```

3. **System Dependencies** (for Tauri)
   - **Linux**: `libwebkit2gtk-4.0-dev`, `build-essential`, `curl`, `wget`, `libssl-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`
     ```bash
     sudo apt update
     sudo apt install libwebkit2gtk-4.0-dev build-essential curl wget libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev
     ```
   - **macOS**: Xcode Command Line Tools
     ```bash
     xcode-select --install
     ```
   - **Windows**: Microsoft Visual Studio C++ Build Tools and WebView2

4. **Optional but Recommended**:
   - `ripgrep` for fast file searching
   - `typescript-language-server` for TypeScript symbol extraction

## Installation

1. **Clone or navigate to the project directory**:
   ```bash
   cd ideai
   ```

2. **Install dependencies**:
   ```bash
   yarn install
   # or
   npm install
   ```

3. **Install Tauri CLI** (if not already installed):
   ```bash
   cargo install tauri-cli
   ```

## Development

**⚠️ Important**: Due to a known Tauri v2 workspace limitation, use the two-terminal workflow described in [DEV_WORKFLOW.md](./DEV_WORKFLOW.md).

### Quick Start (Two Terminals)

```bash
# Terminal 1: Frontend dev server
yarn dev

# Terminal 2: Tauri backend
cd src-tauri && cargo run
```

This approach:
- ✅ Hot-reloads frontend changes automatically (Vite)
- ✅ Allows backend changes (restart Terminal 2)
- ✅ Bypasses Tauri CLI workspace limitations

**See [DEV_WORKFLOW.md](./DEV_WORKFLOW.md) for detailed instructions.**

### Alternative: Try Single Command

```bash
yarn tauri:dev
```

If this works for you, great! If you see "No package info in the config file" errors, use the two-terminal workflow above.

## Building

Build the app for production:

```bash
yarn tauri:build
# or
npm run tauri:build
```

The built application will be in `src-tauri/target/release/` (or `debug` for debug builds).

## AI Configuration

The IDE supports multiple AI providers:

1. **Ollama (Local)** - Recommended for privacy and offline use
   - Install Ollama: https://ollama.ai
   - Run: `ollama pull llama3`
   - Configure in Settings → AI

2. **OpenAI** - Standard OpenAI API
   - Enter API key in Settings → AI

3. **Custom API** - Any OpenAI-compatible endpoint
   - Configure base URL and API key in Settings → AI

**Security**: API keys are stored locally (not committed to git). For production, consider using OS keychain integration.

### Backend URL (Optional - for mobile companion)

Set your backend API URL in a `.env` file:

```env
VITE_BACKEND_URL=http://localhost:3000
VITE_WS_URL=ws://localhost:3000
```

Or set environment variables:

```bash
export VITE_BACKEND_URL=http://your-backend-url.com
export VITE_WS_URL=ws://your-backend-url.com
```

### Backend API Endpoints

The app expects the following backend endpoints:

- `POST /pair/start` - Create pairing session
- `POST /pair/complete` - Complete pairing
- `GET /workspaces` - List workspaces
- `GET /workspaces/{id}/tree` - Get workspace file tree
- `GET /workspaces/{id}/file?path=...` - Get file content
- `GET /workspaces/{id}/patches?status=pending` - Get pending patches
- `POST /workspaces/{id}/patches` - Create patch set
- `POST /workspaces/{id}/patches/{patchId}/decision` - Approve/reject patch
- `PATCH /workspaces/{id}/patches/{patchId}` - Update patch status

### WebSocket Events

The app uses Socket.IO for realtime communication:

**Outbound events** (desktop → backend):
- `patch.created`
- `patch.updated`
- `agent.step.done`
- `tests.failed`
- `conflict.detected`

**Inbound events** (backend → desktop):
- `patch.decision` - Mobile approval/rejection
- `connection.status` - Connection status updates

## Project Structure

```
cursor-desktop-ide/
├── src-tauri/              # Tauri backend (Rust)
│   ├── Cargo.toml
│   ├── build.rs
│   └── src/
│       ├── main.rs         # Tauri entry point
│       └── cmd.rs          # Tauri commands
├── src/                    # Frontend (React + TypeScript)
│   ├── components/         # UI components
│   │   ├── Explorer.tsx
│   │   ├── Editor.tsx
│   │   ├── Terminal.tsx
│   │   ├── AIPanel.tsx
│   │   ├── PatchInbox.tsx
│   │   └── DiffViewer.tsx
│   ├── stores/             # Zustand stores
│   │   ├── workspace.ts
│   │   ├── ai.ts
│   │   └── pairing.ts
│   ├── utils/              # Utilities
│   │   ├── backend.ts      # Backend API client
│   │   ├── indexing.ts     # File indexing
│   │   └── git.ts          # Git integration
│   ├── types/              # TypeScript types
│   │   └── protocol.ts     # Backend protocol types
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── tauri.conf.json
└── README.md
```

## Usage

1. **Open Workspace**: Click "Open Workspace" to select a folder
2. **Browse Files**: Use the Explorer panel to navigate files
3. **Edit Code**: Click files to open them in the editor
4. **Run Commands**: Use the Terminal panel to execute commands
5. **AI Assistance**: Use the AI Panel for chat or Composer mode
6. **Review Patches**: Check the Patch Inbox for pending patches
7. **Pair with Mobile**: Click "Start Pairing" to connect with mobile companion

## Safety Features

- **Never reads `.env` files or secrets** - Sensitive files are filtered out
- **Confirmation required** - Destructive actions (rename/delete/large patches) require explicit confirmation
- **Token redaction** - Sensitive tokens are redacted in output
- **Patch review** - All patches must be reviewed before applying

## Troubleshooting

**See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for detailed troubleshooting guide.**

### Tauri build fails

- Ensure all system dependencies are installed (see Prerequisites)
- Try `cargo clean` and rebuild
- Check Rust version: `rustc --version` (should be 1.70+)

### "No package info in the config file" error

This is a known Tauri v2 workspace limitation. **Solution**: Use the two-terminal development workflow described in [DEV_WORKFLOW.md](./DEV_WORKFLOW.md). See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for more details.

### Frontend build fails

- Clear node_modules and reinstall: `rm -rf node_modules && yarn install`
- Check Node.js version: `node --version` (should be v18+)

### Backend connection fails

- Verify backend URL in `.env` or environment variables
- Check backend is running and accessible
- Review browser console for connection errors

### ripgrep not found

- Install ripgrep: `sudo apt install ripgrep` (Linux) or `brew install ripgrep` (macOS)
- The app will continue to work without ripgrep, but search will be limited

## Development Notes

- The backend client (`src/utils/backend.ts`) includes mock implementations for development
- Replace mock functions with real API calls when backend is ready
- WebSocket connection is optional - app works without it but loses realtime features
- TypeScript symbol extraction requires `typescript-language-server` to be installed

## License

[Your License Here]

## Contributing

[Contributing Guidelines Here]
