import { parseScript } from './parser';

/**
 * Uses Vite's import.meta.glob to load all `.script` files from the monorepo's `syn/levels/` folder.
 */
export function loadAllLevels() {
  // We use eager: true so the strings are bundled directly.
  // We specify query: '?raw' to load as plain text.
  const modules = import.meta.glob('../../syn/levels/*.script', { query: '?raw', import: 'default', eager: true });
  
  const levels = [];
  for (const path in modules) {
    const rawContent = modules[path];
    const filename = path.split('/').pop();
    
    try {
      const parsed = parseScript(rawContent);
      levels.push({
        path,
        filename,
        rawContent,
        parsed
      });
    } catch (e) {
      console.error(`Failed to parse level ${filename}:`, e);
    }
  }

  // Sort them loosely by name/number
  return levels.sort((a, b) => a.filename.localeCompare(b.filename, undefined, { numeric: true }));
}
