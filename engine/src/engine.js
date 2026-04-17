export class GameEngine {
  constructor(parsedLevel) {
    this.metadata = parsedLevel.metadata;
    this.rules = parsedLevel.rules;
    
    this.width = parsedLevel.map[0] ? parsedLevel.map[0].entities.length : 0;
    this.height = parsedLevel.map.length;
    
    // Decompose into background and foreground
    this.bg = Array.from({ length: this.height }, () => new Array(this.width).fill(null));
    this.fg = Array.from({ length: this.height }, () => new Array(this.width).fill(null));

    // Special mappings for combo entities (BoxOnTarget, etc.)
    // In our simplified engine, we just hardcode common Sokoban decompositions
    // or infer from the name containing "On"
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        let ent = parsedLevel.map[y].entities[x];
        
        if (!ent || ent === 'Empty') {
          this.bg[y][x] = 'Empty';
          continue;
        }

        if (ent === 'BoxOnTarget') {
          this.bg[y][x] = 'Target';
          this.fg[y][x] = 'Box';
          continue;
        }

        if (ent === 'PlayerOnTarget') {
          this.bg[y][x] = 'Target';
          this.fg[y][x] = 'Player';
          continue;
        }

        // Usually Walls, Targets are background
        if (['Wall', 'Target'].includes(ent)) {
          this.bg[y][x] = ent;
        } else {
          // Player, Box are foreground
          this.fg[y][x] = ent;
          // Fill background with Empty underneath
          this.bg[y][x] = 'Empty';
        }
      }
    }
  }

  getPlayerPos() {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.fg[y][x] === 'Player') {
          return { x, y };
        }
      }
    }
    return null;
  }

  isWin() {
    // True if all Boxes are on Targets
    let targetCount = 0;
    let boxOnTargetCount = 0;

    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.bg[y][x] === 'Target') {
          targetCount++;
          if (this.fg[y][x] === 'Box') {
            boxOnTargetCount++;
          }
        }
      }
    }

    return targetCount > 0 && targetCount === boxOnTargetCount;
  }

  // Attempt to move dx, dy. Returns true if state changed.
  movePlayer(dx, dy) {
    const pos = this.getPlayerPos();
    if (!pos) return false;

    // Try to apply translation to Player
    return this._tryMove('Player', pos.x, pos.y, dx, dy);
  }

  _tryMove(entity, x, y, dx, dy) {
    const tx = x + dx;
    const ty = y + dy;

    // Bounds check
    if (tx < 0 || tx >= this.width || ty < 0 || ty >= this.height) {
      return false; 
    }

    // Checking obstacle
    const obstacleFg = this.fg[ty][tx];
    const obstacleBg = this.bg[ty][tx];

    // If there is a wall, it fails immediately unless rule overrides (we assume walls are rigid)
    if (obstacleBg === 'Wall') {
      // Check if there is a rule for "Mover bumps Wall"
      let bumpedWallRule = this.rules.find(r => r.mover === entity && r.obstacle === 'Wall');
      if (!bumpedWallRule || bumpedWallRule.actions[0] !== 'push Wall') { // you can't push a wall usually
         return false;
      }
    }

    if (obstacleFg) {
      // There's a foreground entity in the way
      // Look up rule: Entity bumps ObstacleFg
      let rule = this.rules.find(r => r.mover === entity && r.obstacle === obstacleFg);
      
      if (rule) {
        // Evaluate actions
        for (let action of rule.actions) {
          if (action.startsWith('push')) {
            const [, pushedEntity] = action.split(' ');
            if (pushedEntity === obstacleFg) {
              // Recursively try to push
              const pushSuccess = this._tryMove(obstacleFg, tx, ty, dx, dy);
              if (!pushSuccess) {
                // If push failed, we cannot move into this tile
                return false;
              }
            }
          } else if (action === 'cancel') {
             return false;
          }
        }
      } else {
        // No rule means solid collision, cancel
        return false;
      }
    }
    
    // Check again, since recursive push might have modified fg
    if (this.fg[ty][tx]) {
        return false; // Still obstructed
    }

    // Apply movement
    this.fg[y][x] = null;
    this.fg[ty][tx] = entity;

    return true;
  }
}
