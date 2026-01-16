/**
 * RAG (Retrieval Augmented Generation) Indexing Module
 * Handles embedding generation and vector storage for codebase indexing
 */

use rusqlite::{Connection, params};
use serde::{Deserialize, Serialize};
use anyhow::Result;
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize)]
pub struct CodeChunk {
    pub id: String,
    pub file_path: String,
    pub content: String,
    pub start_line: u32,
    pub end_line: u32,
    pub embedding: Option<Vec<f32>>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SearchResult {
    pub chunk_id: String,
    pub file_path: String,
    pub content: String,
    pub start_line: u32,
    pub end_line: u32,
    pub similarity: f32,
}

pub struct RAGIndex {
    db_path: PathBuf,
}

impl RAGIndex {
    pub fn new(db_path: PathBuf) -> Result<Self> {
        let index = RAGIndex { db_path };
        index.init_db()?;
        Ok(index)
    }

    fn init_db(&self) -> Result<()> {
        let conn = Connection::open(&self.db_path)?;
        
        // Create chunks table
        conn.execute(
            "CREATE TABLE IF NOT EXISTS chunks (
                id TEXT PRIMARY KEY,
                file_path TEXT NOT NULL,
                content TEXT NOT NULL,
                start_line INTEGER NOT NULL,
                end_line INTEGER NOT NULL,
                embedding BLOB,
                created_at INTEGER NOT NULL
            )",
            [],
        )?;

        // Create index for file_path
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_file_path ON chunks(file_path)",
            [],
        )?;

        Ok(())
    }

    pub fn add_chunk(&self, chunk: CodeChunk) -> Result<()> {
        let conn = Connection::open(&self.db_path)?;
        
        let embedding_blob = chunk.embedding.as_ref()
            .map(|e| serde_json::to_vec(e).unwrap_or_default());
        
        conn.execute(
            "INSERT OR REPLACE INTO chunks (id, file_path, content, start_line, end_line, embedding, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                chunk.id,
                chunk.file_path,
                chunk.content,
                chunk.start_line,
                chunk.end_line,
                embedding_blob,
                std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .unwrap()
                    .as_secs()
            ],
        )?;

        Ok(())
    }

    pub fn search_similar(&self, query_embedding: &[f32], limit: usize) -> Result<Vec<SearchResult>> {
        let conn = Connection::open(&self.db_path)?;
        
        // Simple cosine similarity search
        // In production, use a proper vector database like sqlite-vss or pgvector
        let mut stmt = conn.prepare(
            "SELECT id, file_path, content, start_line, end_line, embedding FROM chunks WHERE embedding IS NOT NULL"
        )?;
        
        let rows = stmt.query_map([], |row| {
            let id: String = row.get(0)?;
            let file_path: String = row.get(1)?;
            let content: String = row.get(2)?;
            let start_line: u32 = row.get(3)?;
            let end_line: u32 = row.get(4)?;
            let embedding_blob: Option<Vec<u8>> = row.get(5)?;
            
            Ok((id, file_path, content, start_line, end_line, embedding_blob))
        })?;

        let mut results: Vec<(SearchResult, f32)> = Vec::new();

        for row in rows {
            let (id, file_path, content, start_line, end_line, embedding_blob) = row?;
            
            if let Some(blob) = embedding_blob {
                if let Ok(embedding) = serde_json::from_slice::<Vec<f32>>(&blob) {
                    let similarity = cosine_similarity(&query_embedding, &embedding);
                    results.push((
                        SearchResult {
                            chunk_id: id,
                            file_path,
                            content,
                            start_line,
                            end_line,
                            similarity,
                        },
                        similarity,
                    ));
                }
            }
        }

        // Sort by similarity and take top results
        results.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap_or(std::cmp::Ordering::Equal));
        results.truncate(limit);

        Ok(results.into_iter().map(|(r, _)| r).collect())
    }

    pub fn delete_file_chunks(&self, file_path: &str) -> Result<()> {
        let conn = Connection::open(&self.db_path)?;
        conn.execute("DELETE FROM chunks WHERE file_path = ?1", params![file_path])?;
        Ok(())
    }
}

fn cosine_similarity(a: &[f32], b: &[f32]) -> f32 {
    if a.len() != b.len() {
        return 0.0;
    }
    
    let dot_product: f32 = a.iter().zip(b.iter()).map(|(x, y)| x * y).sum();
    let norm_a: f32 = a.iter().map(|x| x * x).sum::<f32>().sqrt();
    let norm_b: f32 = b.iter().map(|x| x * x).sum::<f32>().sqrt();
    
    if norm_a == 0.0 || norm_b == 0.0 {
        return 0.0;
    }
    
    dot_product / (norm_a * norm_b)
}

/// Generate embeddings using Ollama API
pub async fn generate_embedding(text: &str, ollama_url: &str, model: &str) -> Result<Vec<f32>> {
    let client = reqwest::Client::new();
    let url = format!("{}/api/embeddings", ollama_url);
    
    let response = client
        .post(&url)
        .json(&serde_json::json!({
            "model": model,
            "prompt": text
        }))
        .send()
        .await?;
    
    if !response.status().is_success() {
        return Err(anyhow::anyhow!("Ollama API error: {}", response.status()));
    }
    
    let json: serde_json::Value = response.json().await?;
    let embedding = json["embedding"]
        .as_array()
        .ok_or_else(|| anyhow::anyhow!("Invalid embedding response"))?
        .iter()
        .map(|v| v.as_f64().unwrap_or(0.0) as f32)
        .collect();
    
    Ok(embedding)
}
