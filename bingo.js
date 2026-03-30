import { TILE_PACKS } from './constants.js';

export class BingoGame {
  constructor(state, storageRef) {
    this.state = state;
    this.storage = storageRef;
    this.size = 5;
    this.freeSpaceIndex = 12; // Middle of 5x5 grid
  }

  generateCard(packName = 'classic') {
    let pool = [...(TILE_PACKS[packName] || TILE_PACKS.classic)];

    // Ensure we have enough unique tiles
    if (pool.length < 24) {
      pool = [...pool, ...TILE_PACKS.classic].filter((item, index, self) => self.indexOf(item) === index);
    }

    // Shuffle pool
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const card = [];
    let poolIndex = 0;

    for (let i = 0; i < this.size * this.size; i++) {
      if (i === this.freeSpaceIndex) {
        card.push("FREE SPACE");
      } else {
        card.push(pool[poolIndex++]);
      }
    }

    this.state.game.currentCard = card;
    this.state.game.marked = { [this.freeSpaceIndex]: true }; // FREE SPACE always marked
    this.state.game.lastAction = null;
    this.state.game.bingos = 0;
    this.state.game.winningIndices = [];

    this.state.stats.cardsGenerated++;

    this.saveState();
  }

  toggleMark(index) {
    if (index === this.freeSpaceIndex) return; // Cannot toggle FREE SPACE

    const wasMarked = !!this.state.game.marked[index];

    this.state.game.lastAction = { index, wasMarked };

    if (wasMarked) {
      delete this.state.game.marked[index];
    } else {
      this.state.game.marked[index] = true;

      const tileText = this.state.game.currentCard[index];
      this.state.stats.tileMarkCounts[tileText] = (this.state.stats.tileMarkCounts[tileText] || 0) + 1;
    }

    this.saveState();
  }

  undo() {
    if (!this.state.game.lastAction) return;

    const { index, wasMarked } = this.state.game.lastAction;

    if (wasMarked) {
      this.state.game.marked[index] = true;
    } else {
      delete this.state.game.marked[index];
    }

    this.state.game.lastAction = null;
    this.saveState();
  }

  resetMarks() {
    this.state.game.marked = { [this.freeSpaceIndex]: true };
    this.state.game.lastAction = null;
    this.state.game.bingos = 0;
    this.state.game.winningIndices = [];
    this.saveState();
  }

  checkWinConditions() {
    const lines = [];
    const size = this.size;

    // Horizontal
    for (let row = 0; row < size; row++) {
      const line = [];
      for (let col = 0; col < size; col++) {
        line.push(row * size + col);
      }
      lines.push(line);
    }

    // Vertical
    for (let col = 0; col < size; col++) {
      const line = [];
      for (let row = 0; row < size; row++) {
        line.push(row * size + col);
      }
      lines.push(line);
    }

    // Diagonals
    const diag1 = [];
    const diag2 = [];
    for (let i = 0; i < size; i++) {
      diag1.push(i * size + i);
      diag2.push(i * size + (size - 1 - i));
    }
    lines.push(diag1);
    lines.push(diag2);

    let bingos = 0;
    const winningIndices = new Set();

    for (const line of lines) {
      if (line.every(index => this.state.game.marked[index])) {
        bingos++;
        line.forEach(index => winningIndices.add(index));
      }
    }

    const previousBingos = this.state.game.bingos || 0;

    this.state.game.bingos = bingos;
    this.state.game.winningIndices = Array.from(winningIndices);

    if (bingos > previousBingos) {
      this.state.stats.totalBingos += (bingos - previousBingos);
    }
  }

  async saveState() {
     this.checkWinConditions();
     await this.storage.saveState(this.state);
  }
}
