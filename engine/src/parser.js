/**
 * Parses a .script string into a Level object.
 */
export function parseScript(content) {
  const sections = {
    Metadata: {},
    Legend: {},
    Map: [],
    Rules: []
  };

  const lines = content.split(/\r?\n/);
  let currentSection = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Skip empty lines or purely comments outside of a section
    // but in Map, empty lines might be relevant, so we handle that based on currentSection
    if (trimmed.startsWith('#') && currentSection !== 'Map' && currentSection !== 'Legend') {
      // It's a comment
      continue;
    }

    // Check for section header
    const sectionMatch = trimmed.match(/^\[(.*?)\]$/);
    if (sectionMatch) {
      currentSection = sectionMatch[1];
      continue;
    }

    if (!currentSection || trimmed === '') {
      continue;
    }

    switch (currentSection) {
      case 'Metadata': {
        const pivot = line.indexOf(':');
        if (pivot !== -1) {
          const key = line.slice(0, pivot).trim();
          const val = line.slice(pivot + 1).trim();
          sections.Metadata[key] = val;
        }
        break;
      }
      case 'Legend': {
        // e.g. # = Wall
        // @ = Player
        // '  = Empty' (space)
        const pivot = line.indexOf('=');
        if (pivot !== -1) {
          const char = line.slice(0, pivot); // don't trim right away to allow space
          const entityPart = line.slice(pivot + 1).trim(); // "Wall"
          
          let actualChar = char;
          if (actualChar.length > 0 && actualChar[actualChar.length - 1] === ' ') {
            actualChar = actualChar.slice(0, -1);
          }
          if (actualChar.length === 0) actualChar = ' '; // default to space if empty

          sections.Legend[actualChar[actualChar.length - 1] || ' '] = entityPart;
        }
        break;
      }
      case 'Map': {
        // Split map line into chars.
        sections.Map.push(line.split(''));
        break;
      }
      case 'Rules': {
        // e.g. Player bumps Box:
        //        push Box
        // We will store rule trigger and actions.
        if (trimmed.endsWith(':')) {
           const conditionStr = trimmed.slice(0, -1).trim();
           const match = conditionStr.match(/(\w+)\s+bumps\s+(\w+)/);
           if (match) {
             const mover = match[1];
             const obstacle = match[2];
             
             // The next line(s) contain the actions.
             const actions = [];
             while (i + 1 < lines.length && lines[i + 1].startsWith('  ')) {
               i++;
               actions.push(lines[i].trim());
             }

             sections.Rules.push({
               trigger: 'bumps',
               mover,
               obstacle,
               actions
             });
           }
        }
        break;
      }
      default:
        break;
    }
  }

  // Post-process the map from characters to entity names based on Legend
  const parsedMap = [];
  sections.Map.forEach(row => {
    const parsedRow = row.map(char => sections.Legend[char] || null);
    parsedMap.push({ raw: row, entities: parsedRow });
  });

  return {
    metadata: sections.Metadata,
    legend: sections.Legend,
    map: parsedMap,
    rules: sections.Rules
  };
}
