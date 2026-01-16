# Cursor-little-big-brother Feature Checklist

This document tracks the implementation status of features according to the specification.

## Legend
- ✅ DONE - Feature is complete and working
- 🚧 PARTIAL - Feature is partially implemented
- 📋 PLANNED - Feature is planned but not yet implemented
- ❌ NOT STARTED - Feature hasn't been started

---

## Phase 1: Bootable IDE Shell (MVP)

### 0) Project Foundations
- ✅ 0.1 Repo boots successfully (fresh clone → install → dev run)
- ✅ 0.2 One-command dev start (documented)
- ✅ 0.3 Production build works (documented)
- ✅ 0.4 No secrets committed; .env.example provided
- ✅ 0.5 App runs offline (AI disabled mode)

### 1) Desktop Shell & App Lifecycle
- ✅ 1.1 Tauri v2 app shell configured
- 📋 1.2 Cross-platform packaging (Win/macOS/Linux) documented
- 📋 1.3 Auto-updater scaffold (PLANNED - not included in v1)
- ✅ 1.4 Native file dialogs (open folder / open file / save as)
- 📋 1.5 Persist window size/layout between launches
- 📋 1.6 Single-instance lock (PLANNED - not included in v1)
- 📋 1.7 Crash-safe logging + error boundary UI

### 2) Layout & Panels (VS Code / Cursor-like)
- ✅ 2.1 Left sidebar navigation (Explorer/Search/Git/Extensions)
- ✅ 2.2 Center editor with tabs
- ✅ 2.3 Right docked AI panel (toggleable)
- ✅ 2.4 Bottom panel (Terminal/Output/Problems)
- 📋 2.5 Resizable split panes (drag handles)
- ✅ 2.6 Collapsible sidebar + panel toggles
- ✅ 2.7 Command palette opens (Ctrl/Cmd+P)
- ✅ 2.8 Status bar at bottom

### 3) Workspace & File System
- ✅ 3.1 Open folder as workspace root
- ✅ 3.2 File tree render with folders/files
- ✅ 3.3 Expand/collapse folders
- 📋 3.4 Create new file
- 📋 3.5 Create new folder
- 📋 3.6 Rename file/folder
- 📋 3.7 Delete file/folder (with confirm)
- 📋 3.8 Drag/drop reorder (NOT SUPPORTED - explicitly not supported)
- 📋 3.9 "Reveal in OS file manager"
- 📋 3.10 Watch for external file changes + refresh
- 📋 3.11 Respect .gitignore in explorer
- 📋 3.12 Custom ignore file: .clbbignore

### 4) Editor Core (Monaco)
- ✅ 4.1 Monaco editor integrated
- ✅ 4.2 Multi-tab file editing
- ✅ 4.3 Dirty file indicator (unsaved dot)
- 📋 4.4 Save (Ctrl/Cmd+S)
- 📋 4.5 Save All
- 📋 4.6 Auto-save setting (off/on)
- ✅ 4.7 Basic syntax highlighting
- 📋 4.8 Line numbers + minimap toggle
- 📋 4.9 Split editor view (vertical)
- 📋 4.10 Split editor view (horizontal)
- 📋 4.11 Go to line (Ctrl/Cmd+G)
- 📋 4.12 Find in file (Ctrl/Cmd+F)
- 📋 4.13 Replace in file (Ctrl/Cmd+H)
- 📋 4.14 Multiple cursors (Alt+Click)
- 📋 4.15 Format document (if formatter configured)
- 📋 4.16 Format selection
- 📋 4.17 Indentation rules (tabs/spaces setting)
- 📋 4.18 Basic keybindings map

### 5) Search (Filename + Content)
- 📋 5.1 Quick open file (Ctrl/Cmd+P fuzzy)
- ✅ 5.2 Workspace filename search UI in sidebar
- ✅ 5.3 Content search using ripgrep (fast)
- ✅ 5.4 Search results grouped by file
- 📋 5.5 Click result jumps to match
- 📋 5.6 Replace across files
- 📋 5.7 Search respects ignore rules (.gitignore + .clbbignore)

---

## Phase 2: Real Editor + Search
- 🚧 In Progress - See items above

---

## Phase 3: Terminal + Git
- 🚧 Terminal implemented (basic)
- ✅ Git status list, open diff, stage/unstage
- 📋 Git branch switching/pull/push
- 📋 AI commit message generator

---

## Phase 4: AI Chat + Context + Apply Patch
- ✅ AI chat panel UI
- 📋 Streaming responses
- 📋 Slash commands (/explain, /refactor, etc.)
- 📋 Context controls (include current file, selection, etc.)
- ✅ Patch system with review UI
- 📋 Apply patch with confirmation

---

## Phase 5: RAG Indexing
- 📋 Workspace indexing pipeline
- 📋 Embeddings with Ollama
- 📋 SQLite vector store
- 📋 Retrieval and citations

---

## Phase 6: Plugins
- ✅ Plugin system scaffold
- 📋 VS Code extension loading attempt
- 📋 Plugin API implementation
- 📋 Hello-world plugin example

---

## Notes

- Most core UI components are in place
- Settings system implemented with persistence
- Backend integration structure ready (mock/stub implementations)
- Next priorities: Complete editor features, enhance AI integration, add RAG indexing
