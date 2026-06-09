import { TileType } from './types';

export function tileLabel(type: TileType): string {
  switch (type) {
    case TileType.MirrorSlash:
      return '/';
    case TileType.MirrorBackslash:
      return '\\';
    case TileType.SplitterHorizontal:
      return 'H';
    case TileType.SplitterVertical:
      return 'V';
    case TileType.Prism:
      return '◇';
    case TileType.Lens:
      return '◉';
    case TileType.Blocker:
      return '■';
  }
}

export function tileName(type: TileType): string {
  switch (type) {
    case TileType.MirrorSlash:
      return 'Mirror /';
    case TileType.MirrorBackslash:
      return 'Mirror \\';
    case TileType.SplitterHorizontal:
      return 'Splitter H';
    case TileType.SplitterVertical:
      return 'Splitter V';
    case TileType.Prism:
      return 'Prism';
    case TileType.Lens:
      return 'Lens';
    case TileType.Blocker:
      return 'Blocker';
  }
}

export function tileDescription(type: TileType): string {
  switch (type) {
    case TileType.MirrorSlash:
      return 'Reflektiert Licht an einer /-Kante.';
    case TileType.MirrorBackslash:
      return 'Reflektiert Licht an einer \\-Kante.';
    case TileType.SplitterHorizontal:
      return 'Von links/rechts: teilt vertikal. Sonst geradeaus.';
    case TileType.SplitterVertical:
      return 'Von oben/unten: teilt horizontal. Sonst geradeaus.';
    case TileType.Prism:
      return 'Geradeaus; aktiviert angrenzende Kristalle.';
    case TileType.Lens:
      return 'Geradeaus; erhöht Score-Multiplikator.';
    case TileType.Blocker:
      return 'Blockiert Beam und schützt angrenzend vor Blight.';
  }
}

export function isMirror(type: TileType): boolean {
  return type === TileType.MirrorSlash || type === TileType.MirrorBackslash;
}

export function rotateTile(type: TileType): TileType {
  if (type === TileType.MirrorSlash) return TileType.MirrorBackslash;
  if (type === TileType.MirrorBackslash) return TileType.MirrorSlash;
  if (type === TileType.SplitterHorizontal) return TileType.SplitterVertical;
  if (type === TileType.SplitterVertical) return TileType.SplitterHorizontal;
  return type;
}

export function isRotatable(type: TileType): boolean {
  return [TileType.MirrorSlash, TileType.MirrorBackslash, TileType.SplitterHorizontal, TileType.SplitterVertical].includes(type);
}
