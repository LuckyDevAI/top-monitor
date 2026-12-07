import type { ModuleId } from "./top-monitor-types";

export type ResizeEdge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export type ModuleSize = 1 | 2;

export interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ResizeLimits {
  minWidth: number;
  maxWidth: number;
  minHeight: number;
  maxHeight: number;
  minX?: number;
  minY?: number;
}

export const WIDGET_MIN_WIDTH = 230;
export const WIDGET_MAX_WIDTH = 1400;
export const WIDGET_MIN_HEIGHT = 160;
export const WIDGET_DEFAULT_WIDTH = 440;
export const SQUARE_BASE_SIZE = 100;

export const MODULE_TILE_SIZE: Record<ModuleId, ModuleSize> = {
  clock: 1,
  analogClock: 1,
  weather: 1,
  cpu: 1,
  gpu: 1,
  ram: 1,
  network: 1,
  thermals: 1,
  diskIo: 1,
  calendar: 1,
  disks: 2,
  streamDeck: 2,
  virtualDesktops: 1,
};

export function getModuleColSpan(moduleId: ModuleId, gridColumns: number): number {
  const columns = Math.max(1, gridColumns);
  return Math.min(MODULE_TILE_SIZE[moduleId], columns);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function applyWindowResize(
  orig: WindowRect,
  edge: ResizeEdge,
  dx: number,
  dy: number,
  limits: ResizeLimits,
): WindowRect {
  const minX = limits.minX ?? 0;
  const minY = limits.minY ?? 0;
  let { x, y, width, height } = orig;

  if (edge.includes("e")) {
    width = clamp(orig.width + dx, limits.minWidth, limits.maxWidth);
  }
  if (edge.includes("w")) {
    const rightEdge = orig.x + orig.width;
    const maxWidthFromLeft = Math.max(limits.minWidth, rightEdge - minX);
    const nextWidth = clamp(
      orig.width - dx,
      limits.minWidth,
      Math.min(limits.maxWidth, maxWidthFromLeft),
    );
    x = rightEdge - nextWidth;
    width = nextWidth;
  }
  if (edge.includes("s")) {
    height = clamp(orig.height + dy, limits.minHeight, limits.maxHeight);
  }
  if (edge.includes("n")) {
    const bottomEdge = orig.y + orig.height;
    const maxHeightFromTop = Math.max(limits.minHeight, bottomEdge - minY);
    const nextHeight = clamp(
      orig.height - dy,
      limits.minHeight,
      Math.min(limits.maxHeight, maxHeightFromTop),
    );
    y = bottomEdge - nextHeight;
    height = nextHeight;
  }

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}

export function getAdaptiveColumns(containerWidth: number): number {
  if (containerWidth >= 900) return 6;
  if (containerWidth >= 620) return 4;
  if (containerWidth >= 312) return 3;
  if (containerWidth >= 206) return 2;
  return 1;
}

export function getSquareRowHeight(containerWidth: number, columns: number, gap = 6): number {
  const safeCols = Math.max(1, columns);
  const cellWidth = (containerWidth - gap * (safeCols - 1)) / safeCols;
  return Math.round(Math.max(SQUARE_BASE_SIZE, cellWidth));
}

export const HORIZONTAL_ROWS = 2;

export interface HorizontalPlacement {
  row: number;
  col: number;
  span: number;
}

export interface HorizontalLayout {
  placements: Map<ModuleId, HorizontalPlacement>;
  rows: number;
  columns: number;
}

/**
 * In orizzontale i moduli si dispongono sulle due righe di default: la prima
 * riga prende i moduli iniziali fino a metà degli slot totali, la seconda il
 * resto. L'ordine salvato resta leggibile da sinistra a destra e gli slot
 * doppi di Dischi e Stream Deck occupano due colonne.
 */
export function getHorizontalLayout(
  ids: ModuleId[],
  rows = HORIZONTAL_ROWS,
): HorizontalLayout {
  const safeRows = Math.max(1, rows);
  const spans = ids.map((id) => getModuleColSpan(id, safeRows));
  const total = spans.reduce((sum, span) => sum + span, 0);
  const perRow = Math.max(1, Math.ceil(total / safeRows));
  const placements = new Map<ModuleId, HorizontalPlacement>();
  let row = 1;
  let used = 0;
  let col = 1;
  let columns = 1;
  ids.forEach((id, index) => {
    const span = spans[index] ?? 1;
    if (row < safeRows && used > 0 && used + span > perRow) {
      row += 1;
      used = 0;
      col = 1;
    }
    placements.set(id, { row, col, span });
    used += span;
    col += span;
    columns = Math.max(columns, col - 1);
  });
  return { placements, rows: safeRows, columns };
}