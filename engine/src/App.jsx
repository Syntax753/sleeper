import { useState, useEffect, useCallback } from 'react';
import { loadAllLevels } from './loader';
import { GameEngine } from './engine';
import './App.css';

function App() {
  const [levels, setLevels] = useState([]);
  const [currentLevel, setCurrentLevel] = useState(null);
  const [engine, setEngine] = useState(null);
  const [isWin, setIsWin] = useState(false);
  const [triggerRender, setTriggerRender] = useState(0);

  useEffect(() => {
    // Load all scripts on mount
    const loaded = loadAllLevels();
    setLevels(loaded);
  }, []);

  const handleStartLevel = (level) => {
    setCurrentLevel(level);
    const newEngine = new GameEngine(level.parsed);
    setEngine(newEngine);
    setIsWin(false);
    setTriggerRender(r => r + 1);
  };

  const handleBackToMenu = () => {
    setCurrentLevel(null);
    setEngine(null);
  };

  const handleKeyDown = useCallback((e) => {
    if (!engine || isWin) return;
    
    let dx = 0, dy = 0;
    switch(e.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        dy = -1; break;
      case 'ArrowDown':
      case 's':
      case 'S':
        dy = 1; break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        dx = -1; break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        dx = 1; break;
      case 'r':
      case 'R':
        // Restart level
        handleStartLevel(currentLevel);
        return;
      default: return;
    }

    const moved = engine.movePlayer(dx, dy);
    if (moved) {
      setTriggerRender(r => r + 1);
      if (engine.isWin()) {
        setIsWin(true);
      }
    }
  }, [engine, isWin, currentLevel]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const getEntityChar = (bg, fg) => {
    // Determine which character to render given the state of the cell
    // from the engine.
    if (fg === 'Player') return '@';
    if (fg === 'Box') {
      if (bg === 'Target') return '*';
      return '$';
    }
    if (bg === 'Target') return '.';
    if (bg === 'Wall') return '#';
    return ' ';
  };

  const getEntityClass = (bg, fg) => {
    if (fg === 'Player') return 'entity-player';
    if (fg === 'Box') return 'entity-box';
    if (bg === 'Target') return 'entity-target';
    if (bg === 'Wall') return 'entity-wall';
    return 'entity-empty';
  };

  if (!currentLevel) {
    return (
      <div className="menu-container">
        <h1 className="title">SYN ENGINE</h1>
        <p style={{ color: 'var(--text-muted)' }}>Select a level to play.</p>
        
        <div className="level-list">
          {levels.length === 0 && <p>No levels found in syn/levels...</p>}
          {levels.map((level, i) => (
            <div key={i} className="level-card glass-panel" onClick={() => handleStartLevel(level)}>
              <div>
                <div className="level-title">{level.parsed?.metadata?.Name || level.filename}</div>
                <div className="level-filename">{level.path}</div>
              </div>
              <div style={{color: 'var(--accent)'}}>▶</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="game-container">
      <div className="top-bar">
        <button className="btn" onClick={handleBackToMenu}>← Menu</button>
        <div style={{textAlign: 'center'}}>
           <div className="level-title" style={{fontSize:'1.5rem'}}>{currentLevel.parsed.metadata?.Name}</div>
           <div className="level-filename">Use WASD or Arrows to move. Press R to restart.</div>
        </div>
        <button className="btn btn-primary" onClick={() => handleStartLevel(currentLevel)}>Restart</button>
      </div>

      <div style={{position: 'relative'}}>
        <div className="game-board">
          {engine && engine.bg.map((row, y) => (
            <div key={y} className="game-row">
              {row.map((bgEnt, x) => {
                const fgEnt = engine.fg[y][x];
                const char = getEntityChar(bgEnt, fgEnt);
                const className = `game-cell ${getEntityClass(bgEnt, fgEnt)}`;
                return (
                  <div key={x} className={className}>
                    {char}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {isWin && (
          <div className="win-overlay glass-panel" style={{borderRadius: '16px'}}>
            <h2 className="title" style={{marginBottom: '1rem'}}>Level Complete!</h2>
            <button className="btn btn-primary" onClick={handleBackToMenu}>Continue</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
