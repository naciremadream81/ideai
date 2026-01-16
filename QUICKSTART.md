# Quick Start Guide

## Running the IDE

After installing dependencies with `yarn install`, run:

```bash
yarn tauri:dev
```

**Note**: Make sure there's no typo - it's `tauri:dev` (not `tauri:dev~`)

This will:
1. Start the Vite dev server on `http://localhost:1420`
2. Compile the Rust backend
3. Launch the desktop app

## First Time Setup

1. **Install Rust** (if not already installed):
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```

2. **Install Tauri CLI**:
   ```bash
   cargo install tauri-cli
   ```

3. **Install system dependencies** (Linux):
   ```bash
   sudo apt update
   sudo apt install libwebkit2gtk-4.0-dev build-essential curl wget libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev
   ```

4. **Install Ollama** (optional, for local AI):
   ```bash
   curl -fsSL https://ollama.ai/install.sh | sh
   ollama pull llama3
   ```

## Common Issues

### Command not found: `tauri:dev~`
- **Fix**: Use `yarn tauri:dev` (without the `~`)

### Missing dependencies
- **Fix**: Run `yarn install` first, then try again

### Rust compilation errors
- **Fix**: Make sure Rust is installed: `rustc --version`
- If needed: `rustup update`

### Build fails with "can't find crate"
- **Fix**: Run `cargo build` in `src-tauri/` directory first to download Rust dependencies

## Next Steps

1. Open a workspace folder when the app starts
2. Configure AI in Settings (Settings → AI)
3. Start coding!
