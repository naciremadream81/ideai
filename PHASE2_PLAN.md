# Phase 2 Implementation Plan
## Real Editor + Search

**Target**: Complete core editor features and implement fast workspace search

### Priority 1: Search Functionality (5.x)
**Status**: PARTIAL → DONE

1. **Quick Open File (Ctrl/Cmd+P)**
   - [ ] Implement fuzzy file search in CommandPalette
   - [ ] Index all workspace files on load
   - [ ] Show file paths + line numbers in results
   - [ ] Keyboard navigation (arrow keys, Enter to open)

2. **Workspace Filename Search**
   - [ ] Search panel UI enhancement
   - [ ] Real-time search as user types
   - [ ] Show file count + results
   - [ ] Click to open file

3. **Content Search (ripgrep)**
   - [ ] Integrate ripgrep_search command with UI
   - [ ] Search results grouped by file
   - [ ] Click result jumps to match (line number)
   - [ ] Search/replace across files (optional for MVP)
   - [ ] Respect .gitignore + .clbbignore

4. **Search Performance**
   - [ ] Debounce search input (300ms)
   - [ ] Limit initial results (100 files)
   - [ ] "Show more" button for large results
   - [ ] Cache search results

### Priority 2: Editor Core Enhancements (4.x)
**Status**: PARTIAL → DONE

1. **Find & Replace**
   - [ ] Find in file (Ctrl/Cmd+F) - Monaco built-in, verify works
   - [ ] Replace in file (Ctrl/Cmd+H) - Monaco built-in, verify works
   - [ ] Find in selection (optional)
   - [ ] Highlight all matches

2. **Navigation**
   - [ ] Go to line (Ctrl/Cmd+G) - Monaco built-in, verify works
   - [ ] Go to symbol (Ctrl/Cmd+Shift+O) - requires symbol extraction
   - [ ] Breadcrumbs navigation (optional)

3. **Multiple Cursors**
   - [ ] Alt+Click for multiple cursors - verify Monaco default works
   - [ ] Ctrl/Cmd+D for select next occurrence
   - [ ] Ctrl/Cmd+Shift+L for select all occurrences

4. **Formatting**
   - [ ] Format document (Shift+Alt+F / Shift+Option+F)
   - [ ] Format selection (Ctrl+K Ctrl+F)
   - [ ] Auto-format on save (optional)
   - [ ] Configure formatters (prettier, eslint, etc.)

5. **Save All**
   - [ ] Save All command (Ctrl/Cmd+K S)
   - [ ] Command palette integration
   - [ ] Status indicator showing unsaved files count

### Priority 3: File Operations Enhancements (3.x)
**Status**: PARTIAL → DONE

1. **File Watching**
   - [ ] Watch for external file changes (Tauri file watcher)
   - [ ] Show notification when file changed externally
   - [ ] Auto-refresh file tree on change
   - [ ] Handle file deletion gracefully

2. **Reveal in OS File Manager**
   - [ ] Context menu option "Reveal in File Manager"
   - [ ] Use Tauri shell.open() to reveal file
   - [ ] Cross-platform support (Linux/macOS/Windows)

3. **Gitignore Respect**
   - [ ] Parse .gitignore on workspace open
   - [ ] Filter file tree based on gitignore patterns
   - [ ] Option to show ignored files (toggle)
   - [ ] Respect .clbbignore as well

4. **Drag & Drop** (Optional - Low Priority)
   - [ ] File drag within explorer to reorder (complex, defer)

### Priority 4: Settings & UX Polish
**Status**: PARTIAL → DONE

1. **Keybindings**
   - [ ] Keybinding configuration UI (optional - low priority)
   - [ ] Document all keyboard shortcuts
   - [ ] Keyboard shortcuts help panel (Ctrl/Cmd+K Ctrl+H)

2. **Error Boundary**
   - [ ] React error boundary component
   - [ ] Crash-safe error display
   - [ ] Error reporting/logging

3. **Loading States**
   - [ ] Skeleton loaders for file tree
   - [ ] Loading indicators for search
   - [ ] Progress indicators for large operations

4. **Toast Notifications**
   - [ ] Toast notification system
   - [ ] Success/error/info toasts
   - [ ] Auto-dismiss after 3 seconds

### Implementation Order

1. **Week 1: Search**
   - Quick open (fuzzy file search)
   - Filename search in sidebar
   - Content search with ripgrep

2. **Week 2: Editor Enhancements**
   - Find/replace verification
   - Format document
   - Save All
   - Multiple cursors verification

3. **Week 3: File Operations**
   - File watching
   - Reveal in file manager
   - Gitignore filtering

4. **Week 4: Polish**
   - Error boundaries
   - Toast notifications
   - Loading states
   - Documentation

### Acceptance Criteria

**Phase 2 Complete When:**
- [ ] Ctrl/Cmd+P opens fuzzy file search that works
- [ ] Content search returns results in < 500ms for typical repos
- [ ] Find/replace works in editor
- [ ] Format document works (at least for JS/TS)
- [ ] File tree respects .gitignore
- [ ] External file changes are detected and shown
- [ ] No TypeScript compilation errors
- [ ] All Phase 2 checklist items marked DONE or PARTIAL with clear completion path

### Technical Notes

- **ripgrep**: Already integrated in backend, need UI polish
- **Monaco Find/Replace**: Built-in, just needs verification and keyboard shortcuts
- **File Watching**: Use Tauri's file watcher or polling (500ms interval)
- **Fuzzy Search**: Use `fuse.js` or simple string matching for MVP
- **Symbol Extraction**: TypeScript language server integration (Phase 3 or later)

---

**Estimated Effort**: 3-4 weeks for complete Phase 2
**Risk Level**: Low - mostly UI work, backend commands exist
