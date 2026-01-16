# Troubleshooting Guide

## Known Issue: Tauri v2 File Watcher / Workspace Configuration

### Problem

When running `yarn tauri:dev`, you may encounter one of these errors:

1. **With workspace Cargo.toml**: `No package info in the config file`
2. **Without root Cargo.toml**: `failed to watch /home/archie/codebase/ideai/Cargo.toml: No path was found.`

### Root Cause

This is a known limitation in Tauri v2 CLI. The Tauri CLI expects to be able to determine package information from the workspace, but has issues when:
- A workspace `Cargo.toml` exists at the root (can't determine which package to use)
- No `Cargo.toml` exists at the root (can't find the file to watch)

### Current Status

**Issue**: Known Tauri v2 limitation - tracked at: https://github.com/tauri-apps/tauri/issues

**Current Configuration**:
- ✅ Root `Cargo.toml` exists as workspace file: `[workspace] members = ["src-tauri"]`
- ⚠️ This causes "No package info" error when running `tauri dev`

### Recommended Workaround

**Use the manual development workflow** (most reliable):

```bash
# Terminal 1: Start Vite dev server
yarn dev

# Terminal 2: Run Tauri from src-tauri directory
cd src-tauri
cargo run
```

**Alternative**: Try using Tauri CLI with explicit package selection (may work in future Tauri versions):
```bash
# From project root
TAURI_DIR=src-tauri yarn tauri:dev
```

### Long-term Fix

This will be resolved when:
1. Tauri v2 CLI adds support for explicit package selection in workspaces, OR
2. We move to a non-workspace structure (not recommended for multi-crate projects)

**Status**: Waiting for Tauri v2 update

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
