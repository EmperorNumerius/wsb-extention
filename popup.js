import { storage } from './storage.js';
import { BingoGame } from './bingo.js';

let appState;
let game;

const elements = {
  grid: document.getElementById('bingo-grid'),
  statusBadge: document.getElementById('bingo-status'),
  newCardBtn: document.getElementById('new-card-btn'),
  resetMarksBtn: document.getElementById('reset-marks-btn'),
  undoBtn: document.getElementById('undo-btn'),
  settingsToggleBtn: document.getElementById('settings-toggle-btn'),
  settingsPanel: document.getElementById('settings-panel'),
  tilePackSelect: document.getElementById('tile-pack-select'),
  compactModeToggle: document.getElementById('compact-mode-toggle'),
  soundToggle: document.getElementById('sound-toggle'),
  liveWatcherToggle: document.getElementById('live-watcher-toggle'),
  liveIntervalSelect: document.getElementById('live-interval-select'),
  testLiveBtn: document.getElementById('test-live-btn'),
  statCards: document.getElementById('stat-cards'),
  statBingos: document.getElementById('stat-bingos'),
  statLives: document.getElementById('stat-lives'),
  statMostMarked: document.getElementById('stat-most-marked')
};

async function init() {
  appState = await storage.getState();
  game = new BingoGame(appState, storage);

  bindEvents();
  applySettings();
  render();

  // Listen for storage changes from other contexts (like side panel or background)
  storage.onChange((changes) => {
    let shouldRender = false;
    let shouldApplySettings = false;

    if (changes.game) {
      appState.game = changes.game;
      shouldRender = true;
    }
    if (changes.settings) {
      appState.settings = changes.settings;
      shouldApplySettings = true;
      shouldRender = true;
    }
    if (changes.stats) {
      appState.stats = changes.stats;
      shouldRender = true;
    }

    if (shouldApplySettings) applySettings();
    if (shouldRender) render();
  });
}

function bindEvents() {
  elements.newCardBtn.addEventListener('click', () => {
    if (confirm("Are you sure you want to generate a new card? Your current progress will be lost.")) {
      game.generateCard(appState.settings.tilePack);
      render();
    }
  });

  elements.resetMarksBtn.addEventListener('click', () => {
    if (confirm("Reset all marks on the current card?")) {
      game.resetMarks();
      render();
    }
  });

  elements.undoBtn.addEventListener('click', () => {
    game.undo();
    render();
  });

  elements.settingsToggleBtn.addEventListener('click', () => {
    elements.settingsPanel.classList.toggle('hidden');
  });

  elements.tilePackSelect.addEventListener('change', async (e) => {
    appState.settings.tilePack = e.target.value;
    await storage.saveState(appState);
  });

  elements.compactModeToggle.addEventListener('change', async (e) => {
    appState.settings.compactMode = e.target.checked;
    await storage.saveState(appState);
    applySettings();
  });

  elements.soundToggle.addEventListener('change', async (e) => {
    appState.settings.soundEnabled = e.target.checked;
    await storage.saveState(appState);
  });

  elements.liveWatcherToggle.addEventListener('change', async (e) => {
    appState.settings.liveWatcherEnabled = e.target.checked;
    await storage.saveState(appState);
    chrome.runtime.sendMessage({ action: 'UPDATE_LIVE_WATCHER' });
  });

  elements.liveIntervalSelect.addEventListener('change', async (e) => {
    appState.settings.liveCheckIntervalMinutes = parseInt(e.target.value, 10);
    await storage.saveState(appState);
    chrome.runtime.sendMessage({ action: 'UPDATE_LIVE_WATCHER' });
  });

  elements.testLiveBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'TEST_LIVE_NOTIFICATION' });
  });
}

function applySettings() {
  elements.tilePackSelect.value = appState.settings.tilePack;
  elements.compactModeToggle.checked = appState.settings.compactMode;
  elements.soundToggle.checked = appState.settings.soundEnabled;
  elements.liveWatcherToggle.checked = appState.settings.liveWatcherEnabled;
  elements.liveIntervalSelect.value = appState.settings.liveCheckIntervalMinutes.toString();

  if (appState.settings.compactMode) {
    document.body.classList.add('compact');
  } else {
    document.body.classList.remove('compact');
  }
}

// Reuse a single AudioContext to prevent hitting browser limits, especially in the side panel
let audioCtx = null;

function playMarkSound() {
  if (appState.settings.soundEnabled) {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }

    // Resume context if it was suspended (autoplay policy)
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    // A tiny beep as a placeholder
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
  }
}

function render() {
  // If no card exists, auto-generate
  if (!appState.game.currentCard || appState.game.currentCard.length === 0) {
    game.generateCard(appState.settings.tilePack);
    // Since generateCard modifies state and saves async, we just call render again to show it immediately.
    // In a real extension, the storage listener might catch it eventually, but we want it instantly.
    render();
    return;
  }

  // Update Grid
  elements.grid.innerHTML = '';
  const currentCard = appState.game.currentCard;
  const marked = appState.game.marked || {};
  const winningIndices = new Set(appState.game.winningIndices || []);

  currentCard.forEach((text, index) => {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.textContent = text;
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('tabindex', '0');
    cell.setAttribute('aria-label', text);

    if (index === 12) {
      cell.classList.add('free-space');
      cell.setAttribute('aria-readonly', 'true');
    } else {
      if (marked[index]) {
        cell.classList.add('marked');
        cell.setAttribute('aria-selected', 'true');
      } else {
        cell.setAttribute('aria-selected', 'false');
      }

      if (winningIndices.has(index)) {
        cell.classList.add('bingo-line');
      }

      const toggleHandler = () => {
        game.toggleMark(index);
        playMarkSound();
        render(); // Immediately re-render for responsiveness
      };

      cell.addEventListener('click', toggleHandler);
      cell.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleHandler();
        }
      });
    }

    elements.grid.appendChild(cell);
  });

  // Update Status
  const bingos = appState.game.bingos || 0;
  if (bingos === 0) {
    elements.statusBadge.textContent = "No bingo yet";
    elements.statusBadge.className = "status-badge";
  } else {
    elements.statusBadge.textContent = `${bingos} Bingo${bingos > 1 ? 's' : ''}!`;
    elements.statusBadge.className = "status-badge has-bingo";
  }

  // Update Controls
  elements.undoBtn.disabled = !appState.game.lastAction;

  // Update Stats
  elements.statCards.textContent = appState.stats.cardsGenerated || 0;
  elements.statBingos.textContent = appState.stats.totalBingos || 0;
  elements.statLives.textContent = appState.stats.liveSessionsDetected || 0;

  let mostMarkedTile = "None";
  let maxMarks = 0;
  if (appState.stats.tileMarkCounts) {
    for (const [tile, count] of Object.entries(appState.stats.tileMarkCounts)) {
      if (count > maxMarks) {
        maxMarks = count;
        mostMarkedTile = tile;
      }
    }
  }

  // Truncate if too long to fit nicely
  if (mostMarkedTile.length > 25) {
    mostMarkedTile = mostMarkedTile.substring(0, 22) + '...';
  }

  if (elements.statMostMarked) {
    elements.statMostMarked.textContent = maxMarks > 0 ? `${mostMarkedTile} (${maxMarks})` : "None";
    elements.statMostMarked.title = mostMarkedTile; // Full text on hover
  }
}

document.addEventListener('DOMContentLoaded', init);
