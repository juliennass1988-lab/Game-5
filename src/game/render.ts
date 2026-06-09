import { getCell, keyOf, sourceMouth } from './board';
import { AppModel, GRID_SIZE, Point, TileType } from './types';
import { tileLabel } from './tiles';

export type CanvasInput = { point: Point | null; x: number; y: number };

function center(point: Point, cellSize: number): Point {
  return { x: point.x * cellSize + cellSize / 2, y: point.y * cellSize + cellSize / 2 };
}

export function canvasPointFromEvent(canvas: HTMLCanvasElement, clientX: number, clientY: number): CanvasInput {
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const cellSize = rect.width / GRID_SIZE;
  const point = { x: Math.floor(x / cellSize), y: Math.floor(y / cellSize) };
  if (point.x < 0 || point.y < 0 || point.x >= GRID_SIZE || point.y >= GRID_SIZE) return { point: null, x, y };
  return { point, x, y };
}

export function renderGame(canvas: HTMLCanvasElement, model: AppModel): void {
  const dpr = window.devicePixelRatio || 1;
  const size = Math.floor(canvas.getBoundingClientRect().width || 420);
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);
  const cellSize = size / GRID_SIZE;
  const level = model.run?.level;

  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#102b25');
  gradient.addColorStop(1, '#071311');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      const px = x * cellSize;
      const py = y * cellSize;
      ctx.fillStyle = (x + y) % 2 === 0 ? '#14352e' : '#173c34';
      ctx.fillRect(px + 2, py + 2, cellSize - 4, cellSize - 4);
      ctx.strokeStyle = '#2a5a4f';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 2, py + 2, cellSize - 4, cellSize - 4);
    }
  }

  const mouth = sourceMouth();
  drawSource(ctx, center({ x: -0.38, y: mouth.y }, cellSize), cellSize);

  if (!level) return;
  const selected = level.selectedCell;
  if (selected) {
    ctx.strokeStyle = '#f7e58b';
    ctx.lineWidth = 4;
    ctx.strokeRect(selected.x * cellSize + 5, selected.y * cellSize + 5, cellSize - 10, cellSize - 10);
  }

  for (const cell of level.cells) {
    const c = center(cell, cellSize);
    if (cell.blight) drawBlight(ctx, c, cellSize);
    if (cell.crystal) drawCrystal(ctx, c, cellSize, level.hitCrystals.has(keyOf(cell)));
    if (cell.beacon) drawBeacon(ctx, c, cellSize, level.activatedBeacons.has(keyOf(cell)));
    if (cell.tile) drawTile(ctx, c, cellSize, cell.tile.type, level.currentBeam.beamTiles.has(keyOf(cell)));
  }

  drawBeam(ctx, level.currentBeam.segments, cellSize);
}

function drawBeam(ctx: CanvasRenderingContext2D, segments: { from: Point; to: Point }[], cellSize: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const width of [10, 4]) {
    ctx.beginPath();
    for (const segment of segments) {
      const from = center(segment.from, cellSize);
      const to = center(segment.to, cellSize);
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
    }
    ctx.strokeStyle = width === 10 ? 'rgba(117, 236, 255, 0.20)' : '#9ff6ff';
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSource(ctx: CanvasRenderingContext2D, c: Point, cellSize: number): void {
  ctx.fillStyle = '#ffdf6e';
  ctx.beginPath();
  ctx.arc(c.x, c.y, cellSize * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7c7';
  ctx.fillRect(c.x, c.y - cellSize * 0.08, cellSize * 0.46, cellSize * 0.16);
}

function drawBeacon(ctx: CanvasRenderingContext2D, c: Point, cellSize: number, active: boolean): void {
  ctx.save();
  ctx.fillStyle = active ? '#ffe27a' : '#6a786f';
  ctx.strokeStyle = active ? '#fff7c2' : '#a4b2aa';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c.x, c.y, cellSize * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (active) {
    ctx.strokeStyle = 'rgba(255, 240, 145, 0.6)';
    ctx.beginPath();
    ctx.arc(c.x, c.y, cellSize * 0.36, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrystal(ctx: CanvasRenderingContext2D, c: Point, cellSize: number, hit: boolean): void {
  ctx.save();
  ctx.fillStyle = hit ? '#ff8df1' : '#76528f';
  ctx.strokeStyle = hit ? '#ffd5fb' : '#b390c8';
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - cellSize * 0.24);
  ctx.lineTo(c.x + cellSize * 0.18, c.y);
  ctx.lineTo(c.x, c.y + cellSize * 0.24);
  ctx.lineTo(c.x - cellSize * 0.18, c.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBlight(ctx: CanvasRenderingContext2D, c: Point, cellSize: number): void {
  ctx.save();
  ctx.fillStyle = '#31152a';
  ctx.strokeStyle = '#7d315f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c.x, c.y, cellSize * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b14a87';
  ctx.beginPath();
  ctx.arc(c.x + cellSize * 0.08, c.y - cellSize * 0.05, cellSize * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTile(ctx: CanvasRenderingContext2D, c: Point, cellSize: number, type: TileType, lit: boolean): void {
  ctx.save();
  ctx.fillStyle = lit ? '#224f5c' : '#203b37';
  ctx.strokeStyle = lit ? '#9ff6ff' : '#7ba99b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(c.x - cellSize * 0.31, c.y - cellSize * 0.31, cellSize * 0.62, cellSize * 0.62, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = type === TileType.Blocker ? '#d2b27d' : '#e9fff5';
  ctx.font = `700 ${Math.floor(cellSize * 0.36)}px system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tileLabel(type), c.x, c.y + 1);
  ctx.restore();
}
