/**
 * File Search Utilities
 * Fuzzy file search for quick open functionality
 */

export interface FileSearchResult {
  path: string;
  name: string;
  score: number;
  matches: number[];
}

/**
 * Simple fuzzy matching algorithm
 * Returns score (0-1) and matching character indices
 */
function fuzzyMatch(pattern: string, text: string): { score: number; matches: number[] } {
  const patternLower = pattern.toLowerCase();
  const textLower = text.toLowerCase();
  
  // Exact match gets highest score
  if (textLower.includes(patternLower)) {
    const startIndex = textLower.indexOf(patternLower);
    return {
      score: 1.0,
      matches: Array.from({ length: patternLower.length }, (_, i) => startIndex + i),
    };
  }
  
  // Check if all pattern characters appear in order
  let patternIdx = 0;
  let textIdx = 0;
  const matches: number[] = [];
  
  while (patternIdx < patternLower.length && textIdx < textLower.length) {
    if (patternLower[patternIdx] === textLower[textIdx]) {
      matches.push(textIdx);
      patternIdx++;
    }
    textIdx++;
  }
  
  if (patternIdx === patternLower.length) {
    // All characters matched in order
    const score = patternLower.length / textLower.length;
    return { score: Math.max(0.1, score), matches };
  }
  
  // Partial match - check individual characters
  const matchedChars = patternLower.split('').filter(char => textLower.includes(char)).length;
  const partialScore = matchedChars / patternLower.length * 0.5;
  
  return { score: partialScore, matches: [] };
}

/**
 * Collect all file paths from a file tree
 */
export function collectFilePaths(nodes: any[], prefix: string = ''): string[] {
  const paths: string[] = [];
  
  for (const node of nodes) {
    const fullPath = prefix ? `${prefix}/${node.name}` : node.name;
    
    if (node.isDir && node.children) {
      paths.push(...collectFilePaths(node.children, fullPath));
    } else if (!node.isDir) {
      paths.push(fullPath);
    }
  }
  
  return paths;
}

/**
 * Search files with fuzzy matching
 * Returns results sorted by score (highest first)
 */
export function searchFiles(
  query: string,
  filePaths: string[],
  maxResults: number = 20
): FileSearchResult[] {
  if (!query.trim()) {
    return [];
  }
  
  const results: FileSearchResult[] = [];
  
  for (const filePath of filePaths) {
    const fileName = filePath.split('/').pop() || '';
    const pathMatch = fuzzyMatch(query, filePath);
    const nameMatch = fuzzyMatch(query, fileName);
    
    // Prefer filename matches over full path matches
    const score = nameMatch.score > pathMatch.score ? nameMatch.score * 1.2 : pathMatch.score;
    
    if (score > 0) {
      results.push({
        path: filePath,
        name: fileName,
        score,
        matches: nameMatch.matches.length > 0 ? nameMatch.matches : pathMatch.matches,
      });
    }
  }
  
  // Sort by score (highest first), then by path length (shorter first)
  results.sort((a, b) => {
    if (Math.abs(a.score - b.score) > 0.001) {
      return b.score - a.score;
    }
    return a.path.length - b.path.length;
  });
  
  return results.slice(0, maxResults);
}

/**
 * Highlight matching characters in text
 */
export function highlightMatches(text: string, matchIndices: number[]): string {
  if (matchIndices.length === 0) {
    return text;
  }
  
  const chars = text.split('');
  const highlighted: string[] = [];
  
  for (let i = 0; i < chars.length; i++) {
    if (matchIndices.includes(i)) {
      highlighted.push(`<mark>${chars[i]}</mark>`);
    } else {
      highlighted.push(chars[i]);
    }
  }
  
  return highlighted.join('');
}
