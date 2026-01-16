/**
 * AI Slash Commands
 * Handles special commands that start with / (e.g., /explain, /refactor, /fix)
 */

export type SlashCommand = 
  | '/explain'
  | '/refactor'
  | '/fix'
  | '/generate'
  | '/tests'
  | '/doc';

export interface SlashCommandHandler {
  name: SlashCommand;
  description: string;
  handler: (input: string, context: CommandContext) => Promise<string>;
}

export interface CommandContext {
  workspacePath: string | null;
  currentFile: string | null;
  selectedText: string | null;
  openFiles: string[];
}

/**
 * Parse input to detect slash commands
 */
export function parseSlashCommand(input: string): {
  command: SlashCommand | null;
  rest: string;
} {
  const trimmed = input.trim();
  const commands: SlashCommand[] = ['/explain', '/refactor', '/fix', '/generate', '/tests', '/doc'];
  
  for (const cmd of commands) {
    if (trimmed.startsWith(cmd)) {
      const rest = trimmed.slice(cmd.length).trim();
      return { command: cmd, rest };
    }
  }
  
  return { command: null, rest: trimmed };
}

/**
 * Build prompt based on slash command
 */
export function buildCommandPrompt(
  command: SlashCommand,
  userInput: string,
  context: CommandContext
): string {
  const { currentFile, selectedText, workspacePath } = context;
  
  let prompt = '';
  
  switch (command) {
    case '/explain':
      prompt = `Explain the following code${selectedText ? ' (selected code)' : currentFile ? ` in ${currentFile}` : ''}:\n\n${selectedText || userInput || 'the current file'}\n\nProvide a clear, detailed explanation of what this code does, how it works, and any important details.`;
      break;
      
    case '/refactor':
      prompt = `Refactor the following code${selectedText ? ' (selected code)' : currentFile ? ` in ${currentFile}` : ''}:\n\n${selectedText || userInput || 'the current file'}\n\nImprove the code quality, readability, and maintainability. Provide the refactored code with explanations of changes.`;
      break;
      
    case '/fix':
      prompt = `Fix any bugs or issues in the following code${selectedText ? ' (selected code)' : currentFile ? ` in ${currentFile}` : ''}:\n\n${selectedText || userInput || 'the current file'}\n\nIdentify and fix any bugs, errors, or issues. Provide the fixed code with explanations.`;
      break;
      
    case '/generate':
      prompt = userInput || 'Generate code based on the current context';
      if (currentFile) {
        prompt += `\n\nCurrent file: ${currentFile}`;
      }
      if (selectedText) {
        prompt += `\n\nSelected code:\n${selectedText}`;
      }
      prompt += '\n\nGenerate the requested code with proper implementation.';
      break;
      
    case '/tests':
      prompt = `Generate unit tests for the following code${selectedText ? ' (selected code)' : currentFile ? ` in ${currentFile}` : ''}:\n\n${selectedText || userInput || 'the current file'}\n\nWrite comprehensive unit tests covering edge cases and main functionality.`;
      break;
      
    case '/doc':
      prompt = `Generate documentation for the following code${selectedText ? ' (selected code)' : currentFile ? ` in ${currentFile}` : ''}:\n\n${selectedText || userInput || 'the current file'}\n\nWrite clear documentation including function/class descriptions, parameters, return values, and usage examples.`;
      break;
  }
  
  return prompt;
}

/**
 * Get all available slash commands with descriptions
 */
export function getAvailableCommands(): Array<{ command: SlashCommand; description: string }> {
  return [
    { command: '/explain', description: 'Explain what the code does' },
    { command: '/refactor', description: 'Refactor and improve the code' },
    { command: '/fix', description: 'Fix bugs and issues' },
    { command: '/generate', description: 'Generate new code' },
    { command: '/tests', description: 'Generate unit tests' },
    { command: '/doc', description: 'Generate documentation' },
  ];
}
