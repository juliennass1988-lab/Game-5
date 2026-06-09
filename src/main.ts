import './styles.css';
import { playSfx, setMuted } from './audio/sfx';
import { canvasPointFromEvent, renderGame } from './game/render';
import { buyOrSelectRelic, chooseBoon, cleanseAt, continueAfterFailure, createRun, placeSelected, rotateSelected, selectCard, selectCell } from './game/run';
import { loadSave, resetSave, saveGame } from './game/save';
import { AppModel, GameState } from './game/types';
import { renderScreen, UiHandlers } from './ui/screens';

const model: AppModel = {
  state: GameState.Menu,
  previousState: null,
  save: loadSave(),
  run: null,
  tutorialPanel: 0,
  muted: localStorage.getItem('signal_grove_muted') === 'true',
  runEndSeeds: 0,
  message: 'Wähle eine Karte und platziere sie im Hain.'
};
setMuted(model.muted);

const handlers: UiHandlers = {
  startRun: () => {
    model.run = createRun(model.save);
    model.state = GameState.Playing;
    model.message = 'Route den Beam zu den Beacons.';
    draw();
  },
  openTutorial: () => {
    model.tutorialPanel = 0;
    model.state = GameState.Tutorial;
    draw();
  },
  menu: () => {
    model.state = GameState.Menu;
    draw();
  },
  resetSave: () => {
    if (confirm('Savegame wirklich zurücksetzen?')) {
      model.save = resetSave();
      draw();
    }
  },
  buyRelic: (id) => {
    buyOrSelectRelic(model, id);
    draw();
  },
  selectCard: (index) => {
    selectCard(model, index);
    draw();
  },
  rotate: () => {
    rotateSelected(model);
    draw();
  },
  useDoubleHand: () => {
    import('./game/run').then(({ activateDoubleHand }) => {
      activateDoubleHand(model);
      draw();
    });
  },
  chooseBoon: (boon) => {
    chooseBoon(model, boon);
    playSfx('complete');
    draw();
  },
  pause: () => {
    model.previousState = model.state;
    model.state = GameState.Paused;
    draw();
  },
  resume: () => {
    model.state = GameState.Playing;
    draw();
  },
  continueAfterFailure: () => {
    continueAfterFailure(model);
    draw();
  },
  toggleMute: () => {
    model.muted = !model.muted;
    setMuted(model.muted);
    localStorage.setItem('signal_grove_muted', String(model.muted));
    draw();
  },
  tutorialNext: () => {
    if (model.tutorialPanel >= 3) model.state = GameState.Menu;
    else model.tutorialPanel += 1;
    draw();
  },
  tutorialPrev: () => {
    model.tutorialPanel = Math.max(0, model.tutorialPanel - 1);
    draw();
  }
};

function draw(): void {
  renderScreen(model, handlers);
  const canvas = document.querySelector<HTMLCanvasElement>('#gameCanvas');
  if (canvas) {
    renderGame(canvas, model);
    canvas.addEventListener('click', handleCanvasClick);
  }
}

function handleCanvasClick(event: MouseEvent): void {
  const canvas = event.currentTarget as HTMLCanvasElement;
  const input = canvasPointFromEvent(canvas, event.clientX, event.clientY);
  if (!input.point || model.state !== GameState.Playing) return;
  if (cleanseAt(model, input.point)) {
    playSfx('blight');
    draw();
    return;
  }
  selectCell(model, input.point);
  const beforeBeacons = model.run?.level?.activatedBeacons.size ?? 0;
  const result = placeSelected(model);
  const afterBeacons = model.run?.level?.activatedBeacons.size ?? beforeBeacons;
  if (result === 'invalid') {
    model.message = 'Dieses Feld kann nicht platziert werden.';
  } else {
    playSfx('place');
    if (afterBeacons > beforeBeacons) playSfx('beacon');
    if (result === 'complete') playSfx('complete');
    if (result === 'failed') playSfx('fail');
  }
  draw();
}

window.addEventListener('keydown', (event) => {
  if (model.state === GameState.Playing) {
    const number = Number(event.key);
    if (number >= 1 && number <= 4) {
      selectCard(model, number - 1);
      draw();
    }
    if (event.key.toLowerCase() === 'r') handlers.rotate();
    if (event.key.toLowerCase() === 'p') handlers.pause();
    if (event.key === 'Enter' && model.run?.level?.selectedCell) {
      const result = placeSelected(model);
      if (result !== 'invalid') playSfx(result === 'failed' ? 'fail' : result === 'complete' ? 'complete' : 'place');
      draw();
    }
  } else if (model.state === GameState.Paused && event.key.toLowerCase() === 'p') {
    handlers.resume();
  }
});

window.addEventListener('resize', () => {
  const canvas = document.querySelector<HTMLCanvasElement>('#gameCanvas');
  if (canvas) renderGame(canvas, model);
});

window.addEventListener('beforeunload', () => saveGame(model.save));

draw();
