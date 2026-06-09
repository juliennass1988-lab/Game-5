import { RELICS } from '../game/balance';
import { multiplier, previewSelectedTile } from '../game/run';
import { AppModel, Boon, GameState, RelicId, TileType } from '../game/types';
import { isRotatable, tileDescription, tileLabel, tileName } from '../game/tiles';

export type UiHandlers = {
  startRun: () => void;
  openTutorial: () => void;
  menu: () => void;
  resetSave: () => void;
  buyRelic: (id: RelicId) => void;
  selectCard: (index: number) => void;
  rotate: () => void;
  useDoubleHand: () => void;
  chooseBoon: (boon: Boon) => void;
  pause: () => void;
  resume: () => void;
  continueAfterFailure: () => void;
  toggleMute: () => void;
  tutorialNext: () => void;
  tutorialPrev: () => void;
};

const tutorialPanels = [
  ['Die Quelle', 'Links am Hain sitzt die Lichtquelle. Sie schießt durch die mittlere Reihe nach rechts.'],
  ['Spiegel und Splitter', 'Platziere Karten, um den Beam zu reflektieren oder aufzuteilen. R dreht passende Karten.'],
  ['Beacons und Kristalle', 'Aktiviere genug Beacons für die Ebene. Kristalle sind optional und geben Score.'],
  ['Blight', 'Blight blockiert Licht, wächst nach mehreren Platzierungen und kann nicht bebaut werden.']
];

export function renderScreen(model: AppModel, handlers: UiHandlers): void {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) return;
  app.innerHTML = shell(model, content(model));
  bindHandlers(app, model, handlers);
}

function shell(model: AppModel, inner: string): string {
  return `<div class="app-shell"><header class="topbar"><div><span class="logo-mark">✦</span><strong>Signal Grove</strong></div><button class="ghost" data-action="mute">${model.muted ? '🔇 Ton aus' : '🔊 Ton an'}</button></header>${inner}</div>`;
}

function content(model: AppModel): string {
  switch (model.state) {
    case GameState.Tutorial:
      return tutorial(model);
    case GameState.Playing:
      return game(model);
    case GameState.BoonChoice:
      return boonChoice(model);
    case GameState.Paused:
      return pause(model);
    case GameState.LevelFailed:
      return levelFailed(model);
    case GameState.RunOver:
      return runOver(model);
    case GameState.Menu:
    case GameState.Boot:
    default:
      return menu(model);
  }
}

function menu(model: AppModel): string {
  const relicCards = RELICS.map((relic) => {
    const unlocked = model.save.unlockedRelics.includes(relic.id);
    const selected = model.save.selectedRelic === relic.id;
    const label = unlocked ? (selected ? 'Aktiv' : 'Auswählen') : `${relic.cost} Seeds`;
    return `<button class="relic ${selected ? 'selected' : ''}" data-relic="${relic.id}"><strong>${relic.name}</strong><span>${relic.description}</span><em>${label}</em></button>`;
  }).join('');
  return `<main class="screen menu-screen"><section class="hero card"><h1>Signal Grove</h1><p>Route Licht durch einen wachsenden Hain. Aktiviere Beacons, sammle Kristalle und halte die Blight auf Abstand.</p><div class="menu-actions"><button class="primary" data-action="start">Run starten</button><button data-action="tutorial">Tutorial</button></div></section><section class="card"><h2>Savegame</h2><div class="stat-grid"><span>Seeds</span><strong>${model.save.totalSeeds}</strong><span>Bestscore</span><strong>${model.save.bestScore}</strong><span>Runs</span><strong>${model.save.runsPlayed}</strong></div><button class="danger" data-action="reset">Reset-Save</button></section><section class="card wide"><h2>Meta-Relikte</h2><p>Ein Relikt kann aktiv sein.</p><div class="relic-grid">${relicCards}</div></section></main>`;
}

function tutorial(model: AppModel): string {
  const index = model.tutorialPanel;
  const [title, text] = tutorialPanels[index];
  return `<main class="screen centered"><section class="card tutorial-card"><p class="eyebrow">Panel ${index + 1}/4</p><h1>${title}</h1><p>${text}</p><div class="tutorial-art">${['☀️ → □ → ◎', '╱  ╲  ↕', '◎ ✦ ◇', '▣ spreads'][index]}</div><div class="row"><button data-action="tutorial-prev" ${index === 0 ? 'disabled' : ''}>Zurück</button><button class="primary" data-action="tutorial-next">${index === tutorialPanels.length - 1 ? 'Zum Menü' : 'Weiter'}</button></div></section></main>`;
}

function game(model: AppModel): string {
  const run = model.run;
  const level = run?.level;
  if (!run || !level) return menu(model);
  const hand = level.hand.map((type, index) => cardButton(type, index, level.selectedCard === index)).join('');
  const selectedTile = previewSelectedTile(model);
  const boons = run.boons.length ? run.boons.join(', ') : 'Keine';
  return `<main class="game-layout"><section class="board-panel"><canvas id="gameCanvas" aria-label="Signal Grove Spielfeld"></canvas><p class="message">${model.message}</p></section><aside class="side-panel"><section class="card hud"><div class="stat-row"><span>Ebene</span><strong>${run.floor}/5</strong></div><div class="stat-row"><span>Platzierungen</span><strong>${level.config.placements - level.placementsUsed}/${level.config.placements}</strong></div><div class="stat-row"><span>Score</span><strong>${run.score}</strong></div><div class="stat-row"><span>Ziel-Beacons</span><strong>${level.activatedBeacons.size}/${level.config.beaconGoal}</strong></div><div class="stat-row"><span>Multiplikator</span><strong>x${multiplier(model).toFixed(2)}</strong></div><div class="stat-row"><span>Verluste</span><strong>${run.losses}/2</strong></div></section><section class="card"><h2>Handkarten</h2><div class="hand">${hand}</div><div class="row"><button data-action="rotate" ${selectedTile && isRotatable(selectedTile) ? '' : 'disabled'}>Drehen (R)</button><button data-action="double" ${level.doubleHandAvailable ? '' : 'disabled'}>Doppelhand</button></div><p class="hint">Karte wählen, dann Feld antippen. Säuberung: Blight-Feld antippen.</p></section><section class="card"><h2>Aktive Boons</h2><p>${boons}</p><button data-action="pause">Pause (P)</button></section></aside></main>`;
}

function cardButton(type: TileType, index: number, selected: boolean): string {
  return `<button class="tile-card ${selected ? 'selected' : ''}" data-card="${index}"><span class="tile-glyph">${tileLabel(type)}</span><strong>${tileName(type)}</strong><small>${tileDescription(type)}</small></button>`;
}

function boonChoice(model: AppModel): string {
  const choices = model.run?.boonChoices ?? [];
  return `<main class="screen centered"><section class="card wide"><h1>Grove-Boon wählen</h1><p>Eine Gabe begleitet den restlichen Run.</p><div class="choice-grid">${choices.map((boon, index) => `<button class="choice" data-boon="${index}"><strong>${boon.name}</strong><span>${boon.description}</span></button>`).join('')}</div></section></main>`;
}

function pause(model: AppModel): string {
  return `<main class="screen centered"><section class="card"><h1>Pause</h1><p>Score: ${model.run?.score ?? 0}</p><div class="menu-actions"><button class="primary" data-action="resume">Weiter</button><button data-action="menu">Zum Menü</button></div></section></main>`;
}

function levelFailed(model: AppModel): string {
  return `<main class="screen centered"><section class="card"><h1>Ebene verloren</h1><p>Der Hain hält noch. Verluste: ${model.run?.losses ?? 0}/2</p><button class="primary" data-action="continue-fail">Nächste Ebene</button></section></main>`;
}

function runOver(model: AppModel): string {
  const run = model.run;
  const title = run?.won ? 'Run gewonnen' : 'Run beendet';
  return `<main class="screen centered"><section class="card wide"><h1>${title}</h1><div class="stat-grid"><span>Score</span><strong>${run?.score ?? 0}</strong><span>Abgeschlossene Ebenen</span><strong>${run?.completedLevels ?? 0}/5</strong><span>Erhaltene Seeds</span><strong>${model.runEndSeeds}</strong></div><div class="menu-actions"><button class="primary" data-action="start">Neuer Run</button><button data-action="menu">Hauptmenü</button></div></section></main>`;
}

function bindHandlers(root: HTMLElement, model: AppModel, handlers: UiHandlers): void {
  root.querySelectorAll<HTMLElement>('[data-action]').forEach((element) => {
    element.addEventListener('click', () => {
      const action = element.dataset.action;
      if (action === 'start') handlers.startRun();
      if (action === 'tutorial') handlers.openTutorial();
      if (action === 'menu') handlers.menu();
      if (action === 'reset') handlers.resetSave();
      if (action === 'rotate') handlers.rotate();
      if (action === 'double') handlers.useDoubleHand();
      if (action === 'pause') handlers.pause();
      if (action === 'resume') handlers.resume();
      if (action === 'continue-fail') handlers.continueAfterFailure();
      if (action === 'mute') handlers.toggleMute();
      if (action === 'tutorial-next') handlers.tutorialNext();
      if (action === 'tutorial-prev') handlers.tutorialPrev();
    });
  });
  root.querySelectorAll<HTMLElement>('[data-card]').forEach((element) => {
    element.addEventListener('click', () => handlers.selectCard(Number(element.dataset.card)));
  });
  root.querySelectorAll<HTMLElement>('[data-relic]').forEach((element) => {
    element.addEventListener('click', () => handlers.buyRelic(element.dataset.relic as RelicId));
  });
  root.querySelectorAll<HTMLElement>('[data-boon]').forEach((element) => {
    const boon = model.run?.boonChoices[Number(element.dataset.boon)];
    if (boon) element.addEventListener('click', () => handlers.chooseBoon(boon));
  });
}
