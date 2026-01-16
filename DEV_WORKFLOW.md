# Development Workflow

## Quick Start (Recommended)

Due to a known Tauri v2 workspace limitation, use this two-terminal workflow:

### Terminal 1: Frontend Dev Server
```bash
yarn dev
```
This starts Vite on `http://localhost:1420`

### Terminal 2: Tauri Backend
```bash
cd src-tauri
cargo run
```
This builds and runs the Tauri application, connecting to the Vite dev server.

---

## Alternative: Production Build & Run

If you prefer a single command (but slower iteration):

```bash
# Build everything
yarn build
cd src-tauri
cargo build --release

# Run the built app
cargo run --release
```

---

## Why Two Terminals?

Tauri v2 CLI currently has issues with workspace `Cargo.toml` files at the project root:
- When workspace `Cargo.toml` exists → "No package info" error
- When it doesn't exist → "failed to watch Cargo.toml" error

Running `cargo run` from `src-tauri/` directly bypasses this limitation while still hot-reloading the frontend (Vite) and allowing backend code changes to be picked up on next `cargo run`.

---

## Full Development Cycle

1. **Start dev servers** (two terminals as above)
2. **Edit frontend code** → Vite hot-reloads automatically
3. **Edit Rust code** → Stop Terminal 2 (`Ctrl+C`), run `cargo run` again
4. **Test the app** → It opens automatically when `cargo run` completes

---

## Troubleshooting

If you see errors:
- **"port already in use"** → Another process is using port 1420. Kill it or change the port in `vite.config.ts`
- **"cargo: command not found"** → Install Rust: https://rustup.rs
- **"yarn: command not found"** → Install Node.js and Yarn: https://yarnpkg.com/getting-started/install

See `TROUBLESHOOTING.md` for more details.
