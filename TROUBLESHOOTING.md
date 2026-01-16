# Troubleshooting Guide

## Known Issue: Tauri v2 File Watcher / Workspace Configuration

### Problem

When running `yarn tauri:dev`, you may encounter one of these errors:

1. **Without root Cargo.toml**: `failed to watch /home/archie/codebase/ideai/Cargo.toml: No path was found.`
2. **With workspace Cargo.toml**: `No package info in the config file`

### Root Cause

This appears to be a bug or limitation in Tauri v2 (CLI 2.9.6). The file watcher expects a `Cargo.toml` at the project root, but when a workspace configuration is present, Tauri fails to resolve package information correctly.

### Current Status

**Issue**: Open - This is a Tauri v2 tooling issue, not a problem with our code.

**Workarounds Attempted**:
- ✅ Creating workspace `Cargo.toml` → Causes "No package info" error
- ✅ Removing workspace `Cargo.toml` → Causes file watcher error
- ✅ Using `--no-watch` flag → Still attempts to watch and fails
- ⏳ Empty placeholder `Cargo.toml` → Still triggers "No package info" error

### Recommended Solution (Temporary)

For now, you have two options:

**Option 1: Report to Tauri and wait for fix**
- Report this issue to: https://github.com/tauri-apps/tauri/issues
- Use `yarn build` + run the built binary manually in the meantime

**Option 2: Manual development workflow**
```bash
# Terminal 1: Run Vite dev server
yarn dev

# Terminal 2: Build and run Tauri manually (when needed)
cd src-tauri
cargo build
cargo run
```

### Long-term Fix

When Tauri v2 fixes this issue (or if we find a working configuration), we should:
1. Create a proper workspace `Cargo.toml` at the root
2. Ensure `tauri.conf.json` has all required package information
3. Update this document

### Other Troubleshooting

### Tauri build fails

- Ensure all system dependencies are installed (see README.md Prerequisites)
- Try `cargo clean` and rebuild
- Check Rust version: `rustc --version` (should be 1.70+)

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

## Getting Help

If issues persist:
1. Check Tauri v2 documentation: https://v2.tauri.app
2. Review the project's `tauri.conf.json` configuration
3. Ensure all dependencies are up to date: `yarn install`
4. Check Rust toolchain: `rustc --version` and `cargo --version`
