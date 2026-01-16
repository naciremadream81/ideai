/**
 * Hello World Plugin Example
 * Demonstrates how to create a plugin for Cursor IDE
 */

// Import the Plugin API
declare const PluginAPI: {
  registerCommand: (command: { id: string; label: string; handler: () => void }) => void;
  registerPanel: (panel: { id: string; label: string; component: any }) => void;
  registerStatusBarItem: (item: { id: string; label: string; onClick?: () => void }) => void;
};

// Register a command
PluginAPI.registerCommand({
  id: 'hello-world.greet',
  label: 'Hello World: Greet',
  handler: () => {
    alert('Hello from Hello World plugin!');
  },
});

// Register a simple status bar item
PluginAPI.registerStatusBarItem({
  id: 'hello-world.status',
  label: '👋 Hello World',
  onClick: () => {
    console.log('Hello World plugin clicked!');
  },
});

// Note: Panel registration would require a React component
// For MVP, we'll handle panels separately in the UI

export default {
  name: 'Hello World Plugin',
  version: '1.0.0',
};
