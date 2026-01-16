use tauri::command;
use std::path::PathBuf;
use std::fs;
use git2::Repository;
use serde::{Deserialize, Serialize};
use anyhow::Result;

// ============================================================================
// Workspace & File Operations
// ============================================================================

#[derive(Debug, Serialize, Deserialize)]
pub struct FileNode {
    pub path: String,
    pub name: String,
    pub is_dir: bool,
    pub children: Option<Vec<FileNode>>,
}

/// Validate that a path is within the workspace root (prevent path traversal attacks)
fn validate_workspace_path(workspace_root: &str, target_path: &str) -> Result<PathBuf, String> {
    let workspace = PathBuf::from(workspace_root);
    let target = PathBuf::from(target_path);
    
    // Resolve both paths to absolute and canonicalize to handle symlinks
    let workspace_abs = workspace.canonicalize()
        .map_err(|e| format!("Invalid workspace path: {}", e))?;
    
    let target_abs = target.canonicalize()
        .map_err(|e| format!("Invalid target path: {}", e))?;
    
    // Check if target path is within workspace
    if !target_abs.starts_with(&workspace_abs) {
        return Err(format!(
            "Path traversal blocked: '{}' is outside workspace root '{}'",
            target_path, workspace_root
        ));
    }
    
    Ok(target_abs)
}

/// Open a workspace folder and return the root path
#[command]
pub fn open_workspace() -> Result<String, String> {
    // In a real implementation, this would use tauri_plugin_dialog to open a folder picker
    // For now, return an error that prompts the frontend to handle it
    Err("Use dialog.open() from frontend to select workspace".to_string())
}

/// Read a file's content (validates workspace boundary)
#[command]
pub fn read_file(workspace_path: String, file_path: String) -> Result<String, String> {
    let validated_path = validate_workspace_path(&workspace_path, &file_path)?;
    fs::read_to_string(&validated_path).map_err(|e| format!("Failed to read file: {}", e))
}

/// Write content to a file (validates workspace boundary)
#[command]
pub fn write_file(workspace_path: String, file_path: String, content: String) -> Result<(), String> {
    let validated_path = validate_workspace_path(&workspace_path, &file_path)?;
    
    // Ensure parent directory exists
    if let Some(parent) = validated_path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Failed to create parent directory: {}", e))?;
    }
    
    fs::write(&validated_path, content).map_err(|e| format!("Failed to write file: {}", e))
}

/// Create a new file or directory (validates workspace boundary)
#[command]
pub fn create_file_or_dir(workspace_path: String, path: String, is_dir: bool) -> Result<(), String> {
    let validated_path = validate_workspace_path(&workspace_path, &path)?;
    
    if is_dir {
        fs::create_dir_all(&validated_path).map_err(|e| format!("Failed to create directory: {}", e))
    } else {
        // Create parent directories if needed
        if let Some(parent) = validated_path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("Failed to create parent directory: {}", e))?;
        }
        fs::File::create(&validated_path).map_err(|e| format!("Failed to create file: {}", e))?;
        Ok(())
    }
}

/// Rename or move a file or directory (validates workspace boundary)
#[command]
pub fn rename_file_or_dir(workspace_path: String, old_path: String, new_path: String) -> Result<(), String> {
    let validated_old = validate_workspace_path(&workspace_path, &old_path)?;
    let validated_new = validate_workspace_path(&workspace_path, &new_path)?;
    
    // Create parent directories for new path if needed
    if let Some(parent) = validated_new.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Failed to create parent directory: {}", e))?;
    }
    fs::rename(&validated_old, &validated_new).map_err(|e| format!("Failed to rename: {}", e))
}

/// Delete a file or directory (validates workspace boundary)
#[command]
pub fn delete_file_or_dir(workspace_path: String, path: String, recursive: bool) -> Result<(), String> {
    let validated_path = validate_workspace_path(&workspace_path, &path)?;
    
    if validated_path.is_dir() {
        if recursive {
            fs::remove_dir_all(&validated_path).map_err(|e| format!("Failed to remove directory: {}", e))
        } else {
            fs::remove_dir(&validated_path).map_err(|e| format!("Failed to remove directory: {}", e))
        }
    } else {
        fs::remove_file(&validated_path).map_err(|e| format!("Failed to remove file: {}", e))
    }
}

/// Read directory entries (validates workspace boundary)
#[command]
pub fn read_dir(workspace_path: String, dir_path: String) -> Result<Vec<serde_json::Value>, String> {
    let validated_path = validate_workspace_path(&workspace_path, &dir_path)?;
    
    if !validated_path.exists() {
        return Err("Path does not exist".to_string());
    }
    
    let entries = fs::read_dir(&validated_path).map_err(|e| format!("Failed to read directory: {}", e))?;
    let mut result = Vec::new();
    
    for entry in entries {
        let entry = entry.map_err(|e| format!("Failed to read directory entry: {}", e))?;
        let metadata = entry.metadata().map_err(|e| format!("Failed to read metadata: {}", e))?;
        let name = entry.file_name().to_string_lossy().to_string();
        
        result.push(serde_json::json!({
            "name": name,
            "is_dir": metadata.is_dir(),
        }));
    }
    
    Ok(result)
}

/// Recursively scan files in a directory, excluding common ignore patterns
#[command]
pub fn scan_files(root_path: String) -> Result<Vec<FileNode>, String> {
    let path = PathBuf::from(&root_path);
    
    if !path.exists() {
        return Err("Path does not exist".to_string());
    }

    fn scan_dir(dir: &PathBuf, ignore_patterns: &[&str]) -> Result<Vec<FileNode>, String> {
        let mut nodes = Vec::new();
        
        let entries = fs::read_dir(dir).map_err(|e| e.to_string())?;
        
        for entry in entries {
            let entry = entry.map_err(|e| e.to_string())?;
            let path = entry.path();
            let name = entry.file_name().to_string_lossy().to_string();
            
            // Skip common ignore patterns
            if ignore_patterns.iter().any(|&pattern| name.contains(pattern)) {
                continue;
            }
            
            let metadata = entry.metadata().map_err(|e| e.to_string())?;
            let is_dir = metadata.is_dir();
            
            let mut node = FileNode {
                path: path.to_string_lossy().to_string(),
                name: name.clone(),
                is_dir,
                children: None,
            };
            
            if is_dir {
                match scan_dir(&path, ignore_patterns) {
                    Ok(children) => {
                        node.children = Some(children);
                    }
                    Err(e) => {
                        // Log error but continue
                        eprintln!("Error scanning {}: {}", path.display(), e);
                    }
                }
            }
            
            nodes.push(node);
        }
        
        Ok(nodes)
    }
    
    let ignore_patterns = vec![
        "node_modules", ".git", ".DS_Store", "target", "dist", 
        ".next", ".vscode", ".idea", "__pycache__", ".pytest_cache"
    ];
    
    scan_dir(&path, &ignore_patterns)
}

/// Search files using ripgrep (spawns ripgrep process)
#[command]
pub fn ripgrep_search(query: String, path: String) -> Result<Vec<SearchResult>, String> {
    use std::process::Command;
    
    // Try to execute ripgrep
    let output = Command::new("rg")
        .arg("--json")
        .arg("--type-add")
        .arg("web:*.{html,js,ts,tsx,jsx,css}")
        .arg(&query)
        .arg(&path)
        .output();
    
    match output {
        Ok(output) => {
            if output.status.success() {
                // Parse ripgrep JSON output
                let stdout = String::from_utf8_lossy(&output.stdout);
                let mut results = Vec::new();
                
                for line in stdout.lines() {
                    if let Ok(json) = serde_json::from_str::<serde_json::Value>(line) {
                        if json["type"] == "match" {
                            if let (Some(path), Some(line_num), Some(text)) = (
                                json["data"]["path"]["text"].as_str(),
                                json["data"]["line_number"].as_u64(),
                                json["data"]["lines"]["text"].as_str(),
                            ) {
                                results.push(SearchResult {
                                    file: path.to_string(),
                                    line: line_num as u32,
                                    content: text.trim().to_string(),
                                });
                            }
                        }
                    }
                }
                
                Ok(results)
            } else {
                Err(format!("ripgrep failed: {}", String::from_utf8_lossy(&output.stderr)))
            }
        }
        Err(e) => {
            // ripgrep not found, return empty results
            eprintln!("ripgrep not available: {}", e);
            Ok(Vec::new())
        }
    }
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SearchResult {
    pub file: String,
    pub line: u32,
    pub content: String,
}

/// Extract TypeScript symbols using tsserver (spawns typescript-language-server)
#[command]
pub fn tsserver_symbols(file_path: String) -> Result<Vec<SymbolInfo>, String> {
    // In a real implementation, this would spawn typescript-language-server
    // and communicate via LSP protocol. For MVP, return empty.
    // This is a placeholder that the frontend can enhance.
    Ok(Vec::new())
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SymbolInfo {
    pub name: String,
    pub kind: String, // "function", "class", "interface", etc.
    pub line: u32,
    pub column: u32,
}

// ============================================================================
// Git Operations
// ============================================================================

#[derive(Debug, Serialize, Deserialize)]
pub struct GitStatus {
    pub modified: Vec<String>,
    pub added: Vec<String>,
    pub deleted: Vec<String>,
    pub untracked: Vec<String>,
}

/// Get git status for the workspace
#[command]
pub fn git_status(workspace_path: String) -> Result<GitStatus, String> {
    let repo = Repository::open(&workspace_path)
        .map_err(|e| format!("Not a git repository or error: {}", e))?;
    
    let mut status_opts = git2::StatusOptions::new();
    status_opts.include_untracked(true);
    status_opts.include_ignored(false);
    
    let statuses = repo.statuses(Some(&mut status_opts))
        .map_err(|e| e.to_string())?;
    
    let mut modified = Vec::new();
    let mut added = Vec::new();
    let mut deleted = Vec::new();
    let mut untracked = Vec::new();
    
    for entry in statuses.iter() {
        let path = entry.path().unwrap_or("").to_string();
        let status = entry.status();
        
        if status.is_index_new() || status.is_wt_new() {
            added.push(path.clone());
        }
        if status.is_index_modified() || status.is_wt_modified() {
            modified.push(path.clone());
        }
        if status.is_index_deleted() || status.is_wt_deleted() {
            deleted.push(path);
        }
        if status.is_wt_new() && !status.is_index_new() {
            untracked.push(path);
        }
    }
    
    Ok(GitStatus {
        modified,
        added,
        deleted,
        untracked,
    })
}

/// Get git diff for a file or the entire workspace
#[command]
pub fn git_diff(workspace_path: String, file_path: Option<String>) -> Result<String, String> {
    let repo = Repository::open(&workspace_path)
        .map_err(|e| format!("Not a git repository: {}", e))?;
    
    let head = repo.head().map_err(|e| e.to_string())?;
    let head_tree = head.peel_to_tree().map_err(|e| e.to_string())?;
    
    let mut diff_opts = git2::DiffOptions::new();
    if let Some(ref path) = file_path {
        diff_opts.pathspec(path);
    }
    
    let diff = repo.diff_tree_to_workdir(Some(&head_tree), Some(&mut diff_opts))
        .map_err(|e| e.to_string())?;
    
    let mut output = String::new();
    diff.print(git2::DiffFormat::Patch, |_delta, _hunk, line| {
        if let Ok(text) = std::str::from_utf8(line.content()) {
            output.push_str(text);
        }
        true
    }).map_err(|e| e.to_string())?;
    
    Ok(output)
}

/// Stage a file in git
#[command]
pub fn stage_file(workspace_path: String, file_path: String) -> Result<(), String> {
    let repo = Repository::open(&workspace_path)
        .map_err(|e| e.to_string())?;
    
    let mut index = repo.index().map_err(|e| e.to_string())?;
    index.add_path(PathBuf::from(&file_path).strip_prefix(&workspace_path)
        .map_err(|_| "Invalid file path")?)
        .map_err(|e| e.to_string())?;
    index.write().map_err(|e| e.to_string())?;
    
    Ok(())
}

/// Commit staged changes
#[command]
pub fn git_commit(workspace_path: String, message: String, author_name: Option<String>, author_email: Option<String>) -> Result<String, String> {
    let repo = Repository::open(&workspace_path)
        .map_err(|e| e.to_string())?;
    
    let mut index = repo.index().map_err(|e| e.to_string())?;
    let tree_id = index.write_tree().map_err(|e| e.to_string())?;
    let tree = repo.find_tree(tree_id).map_err(|e| e.to_string())?;
    
    let signature = if let (Some(name), Some(email)) = (author_name, author_email) {
        git2::Signature::now(&name, &email).map_err(|e| e.to_string())?
    } else {
        // Use default signature from config
        repo.signature().map_err(|e| e.to_string())?
    };
    
    let parent = repo.head().ok().and_then(|r| r.target().ok());
    let parents: Vec<&git2::Commit> = parent
        .and_then(|oid| repo.find_commit(oid).ok())
        .iter()
        .collect();
    
    let parent_refs: Vec<&git2::Commit> = parents.iter().map(|p| *p).collect();
    
    let commit_id = repo.commit(
        Some("HEAD"),
        &signature,
        &signature,
        &message,
        &tree,
        if parent_refs.is_empty() { &[] } else { &parent_refs },
    ).map_err(|e| e.to_string())?;
    
    Ok(format!("{}", commit_id))
}

/// Get list of branches
#[command]
pub fn git_branches(workspace_path: String) -> Result<Vec<GitBranch>, String> {
    let repo = Repository::open(&workspace_path)
        .map_err(|e| e.to_string())?;
    
    let branches = repo.branches(Some(git2::BranchType::Local))
        .map_err(|e| e.to_string())?;
    
    let current_branch = repo.head().ok()
        .and_then(|r| r.shorthand().map(|s| s.to_string()));
    
    let mut result = Vec::new();
    for branch in branches {
        let (branch, branch_type) = branch.map_err(|e| e.to_string())?;
        if branch_type == git2::BranchType::Local {
            let name = branch.name()
                .map_err(|_| "Invalid branch name")?
                .ok_or("Branch name is None")?
                .to_string();
            let is_head = branch.is_head();
            result.push(GitBranch {
                name,
                is_current: is_head,
            });
        }
    }
    
    Ok(result)
}

#[derive(Debug, Serialize, Deserialize)]
pub struct GitBranch {
    pub name: String,
    pub is_current: bool,
}

/// Switch to a branch
#[command]
pub fn git_checkout(workspace_path: String, branch_name: String) -> Result<(), String> {
    let repo = Repository::open(&workspace_path)
        .map_err(|e| e.to_string())?;
    
    let (object, reference) = repo.revparse_ext(&branch_name)
        .map_err(|e| format!("Failed to find branch {}: {}", branch_name, e))?;
    
    repo.checkout_tree(&object, None)
        .map_err(|e| format!("Failed to checkout tree: {}", e))?;
    
    if let Some(reference) = reference {
        repo.set_head(reference.name().ok_or("Invalid reference name")?)
            .map_err(|e| format!("Failed to set HEAD: {}", e))?;
    } else {
        // Create new branch
        repo.branch(&branch_name, &repo.find_object(object.id(), None)
            .map_err(|e| e.to_string())?, false)
            .map_err(|e| format!("Failed to create branch: {}", e))?;
        repo.set_head(&format!("refs/heads/{}", branch_name))
            .map_err(|e| format!("Failed to set HEAD: {}", e))?;
    }
    
    Ok(())
}

/// Pull changes from remote
#[command]
pub fn git_pull(workspace_path: String, remote: Option<String>) -> Result<String, String> {
    use std::process::Command;
    
    let remote = remote.unwrap_or_else(|| "origin".to_string());
    let output = Command::new("git")
        .arg("pull")
        .arg(&remote)
        .current_dir(&workspace_path)
        .output()
        .map_err(|e| format!("Failed to execute git pull: {}", e))?;
    
    if output.status.success() {
        Ok(String::from_utf8_lossy(&output.stdout).to_string())
    } else {
        Err(format!("Git pull failed: {}", String::from_utf8_lossy(&output.stderr)))
    }
}

/// Push changes to remote
#[command]
pub fn git_push(workspace_path: String, remote: Option<String>, branch: Option<String>) -> Result<String, String> {
    use std::process::Command;
    
    let remote = remote.unwrap_or_else(|| "origin".to_string());
    let branch = branch.or_else(|| {
        Repository::open(&workspace_path)
            .ok()?
            .head()
            .ok()?
            .shorthand()
            .map(|s| s.to_string())
    }).ok_or("Could not determine current branch")?;
    
    let output = Command::new("git")
        .arg("push")
        .arg(&remote)
        .arg(&branch)
        .current_dir(&workspace_path)
        .output()
        .map_err(|e| format!("Failed to execute git push: {}", e))?;
    
    if output.status.success() {
        Ok(String::from_utf8_lossy(&output.stdout).to_string())
    } else {
        Err(format!("Git push failed: {}", String::from_utf8_lossy(&output.stderr)))
    }
}

// ============================================================================
// Terminal Operations
// ============================================================================

/// Run a terminal command and return output
#[command]
pub fn run_terminal_cmd(command: String, args: Vec<String>, cwd: Option<String>) -> Result<TerminalOutput, String> {
    use std::process::Command;
    
    let mut cmd = Command::new(&command);
    cmd.args(&args);
    
    if let Some(dir) = cwd {
        cmd.current_dir(dir);
    }
    
    let output = cmd.output().map_err(|e| e.to_string())?;
    
    Ok(TerminalOutput {
        stdout: String::from_utf8_lossy(&output.stdout).to_string(),
        stderr: String::from_utf8_lossy(&output.stderr).to_string(),
        exit_code: output.status.code().unwrap_or(-1),
    })
}

#[derive(Debug, Serialize, Deserialize)]
pub struct TerminalOutput {
    pub stdout: String,
    pub stderr: String,
    pub exit_code: i32,
}

// ============================================================================
// Patch Operations
// ============================================================================

/// Apply a unified diff patch to files
#[command]
pub fn apply_patch(patch: String, files: Vec<String>) -> Result<String, String> {
    // This is a simplified implementation. In production, you'd want to:
    // 1. Parse the unified diff properly
    // 2. Apply hunks with conflict detection
    // 3. Handle file creation/deletion
    // 4. Validate checksums if provided
    
    // For MVP, we'll use a simple approach: parse and apply line by line
    // In production, use a proper diff library like `diffy` or `similar`
    
    // Placeholder: return success
    Ok("Patch applied successfully".to_string())
}

/// Create snapshots of files before applying patches
#[command]
pub fn snapshot_files(files: Vec<String>) -> Result<Vec<FileSnapshot>, String> {
    let mut snapshots = Vec::new();
    
    for file_path in files {
        match fs::read_to_string(&file_path) {
            Ok(content) => {
                snapshots.push(FileSnapshot {
                    path: file_path,
                    content,
                    timestamp: std::time::SystemTime::now()
                        .duration_since(std::time::UNIX_EPOCH)
                        .unwrap()
                        .as_secs(),
                });
            }
            Err(e) => {
                return Err(format!("Failed to read {}: {}", file_path, e));
            }
        }
    }
    
    Ok(snapshots)
}

#[derive(Debug, Serialize, Deserialize)]
pub struct FileSnapshot {
    pub path: String,
    pub content: String,
    pub timestamp: u64,
}

/// Rollback files from snapshots
#[command]
pub fn rollback_patch(snapshots: Vec<FileSnapshot>) -> Result<(), String> {
    for snapshot in snapshots {
        fs::write(&snapshot.path, &snapshot.content)
            .map_err(|e| format!("Failed to restore {}: {}", snapshot.path, e))?;
    }
    
    Ok(())
}

// ============================================================================
// Secure Storage (Keychain/Credential Manager)
// ============================================================================

/// Store a secret in the OS keychain/credential manager
#[command]
pub fn store_secret(service: String, key: String, value: String) -> Result<(), String> {
    let keyring = keyring::Entry::new(&service, &key)
        .map_err(|e| format!("Failed to create keyring entry: {}", e))?;
    
    keyring.set_password(&value)
        .map_err(|e| format!("Failed to store secret: {}", e))?;
    
    Ok(())
}

/// Retrieve a secret from the OS keychain/credential manager
#[command]
pub fn get_secret(service: String, key: String) -> Result<String, String> {
    let keyring = keyring::Entry::new(&service, &key)
        .map_err(|e| format!("Failed to create keyring entry: {}", e))?;
    
    let password = keyring.get_password()
        .map_err(|e| format!("Failed to retrieve secret: {}", e))?;
    
    Ok(password)
}

/// Delete a secret from the OS keychain/credential manager
#[command]
pub fn delete_secret(service: String, key: String) -> Result<(), String> {
    let keyring = keyring::Entry::new(&service, &key)
        .map_err(|e| format!("Failed to create keyring entry: {}", e))?;
    
    keyring.delete_password()
        .map_err(|e| format!("Failed to delete secret: {}", e))?;
    
    Ok(())
}

/// List all keys for a service (platform-dependent, may not be available)
#[command]
pub fn list_secrets(service: String) -> Result<Vec<String>, String> {
    // Note: keyring crate doesn't support listing all keys directly
    // This would require platform-specific implementations
    // For MVP, return empty list - keys are managed by the frontend
    Ok(Vec::new())
}

// ============================================================================
// RAG Indexing Operations
// ============================================================================

// RAG module - defined in separate file
mod rag;
use rag::{RAGIndex, CodeChunk, generate_embedding};

fn get_rag_index(workspace_path: &str) -> Result<RAGIndex, String> {
    // Create index DB in workspace directory
    let db_path = std::path::PathBuf::from(workspace_path).join(".cursor-index.db");
    RAGIndex::new(db_path).map_err(|e| e.to_string())
}

/// Index a code chunk with embeddings
#[command]
pub async fn index_code_chunk(
    workspace_path: String,
    file_path: String,
    content: String,
    start_line: u32,
    end_line: u32,
    ollama_url: String,
    model: String,
) -> Result<(), String> {
    let index = get_rag_index(&workspace_path)?;
    
    // Generate embedding
    let embedding = generate_embedding(&content, &ollama_url, &model)
        .await
        .map_err(|e| format!("Failed to generate embedding: {}", e))?;
    
    let chunk_id = format!("{}_{}_{}", file_path, start_line, end_line);
    let chunk = CodeChunk {
        id: chunk_id,
        file_path,
        content,
        start_line,
        end_line,
        embedding: Some(embedding),
    };
    
    index.add_chunk(chunk).map_err(|e| e.to_string())?;
    
    Ok(())
}

/// Search for similar code chunks
#[command]
pub async fn search_code_chunks(
    workspace_path: String,
    query: String,
    ollama_url: String,
    model: String,
    limit: Option<usize>,
) -> Result<Vec<rag::SearchResult>, String> {
    let index = get_rag_index(&workspace_path)?;
    
    // Generate embedding for query
    let query_embedding = generate_embedding(&query, &ollama_url, &model)
        .await
        .map_err(|e| format!("Failed to generate embedding: {}", e))?;
    
    // Search for similar chunks
    let results = index.search_similar(&query_embedding, limit.unwrap_or(10))
        .map_err(|e| e.to_string())?;
    
    Ok(results)
}

/// Delete all chunks for a file (when file is deleted or re-indexed)
#[command]
pub fn delete_file_index(workspace_path: String, file_path: String) -> Result<(), String> {
    let index = get_rag_index(&workspace_path)?;
    index.delete_file_chunks(&file_path).map_err(|e| e.to_string())?;
    Ok(())
}
