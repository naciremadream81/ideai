// Prevents additional console window on Windows in release builds
#![cfg_attr(all(not(debug_assertions), target_os = "windows"), windows_subsystem = "windows")]

use tauri::{Builder, Manager};

mod cmd;

fn main() {
    Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_http::init())
        .invoke_handler(tauri::generate_handler![
            cmd::read_file,
            cmd::write_file,
            cmd::create_file_or_dir,
            cmd::rename_file_or_dir,
            cmd::delete_file_or_dir,
            cmd::read_dir,
            cmd::open_workspace,
            cmd::scan_files,
            cmd::ripgrep_search,
            cmd::tsserver_symbols,
            cmd::git_status,
            cmd::git_diff,
            cmd::stage_file,
            cmd::git_commit,
            cmd::git_branches,
            cmd::git_checkout,
            cmd::git_pull,
            cmd::git_push,
            cmd::run_terminal_cmd,
            cmd::apply_patch,
            cmd::snapshot_files,
            cmd::rollback_patch,
            cmd::store_secret,
            cmd::get_secret,
            cmd::delete_secret,
            cmd::list_secrets,
            cmd::index_code_chunk,
            cmd::search_code_chunks,
            cmd::delete_file_index,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
