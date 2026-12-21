import type { ModuleId } from "./top-monitor-types";

export type ResizeEdge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export type ModuleSize = 1 | 2 | 4;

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

/** Smallest window: the two-column fixed layout (two 100 px squares, gap and chrome). */
export const WIDGET_MIN_WIDTH = 221;
export const WIDGET_MAX_WIDTH = 1400;
export const WIDGET_MIN_HEIGHT = 160;
export const SQUARE_BASE_SIZE = 100;

/** Inter-module gap in CSS px: never part of a module's own measure. */
export const TILE_GAP = 6;
export const MIN_TILE_SIZE = 60;
export const MAX_TILE_SIZE = 600;
/** Vertical mode keeps three columns unless a fixed layout asks for two. */
export const VERTICAL_COLUMNS = 3;
/** The six fixed layouts offered in the menu: one, two or three columns / rows. */
export const VERTICAL_COLUMN_OPTIONS = [1, 2, 3] as const;
export const HORIZONTAL_ROW_OPTIONS = [1, 2, 3] as const;
export type VerticalColumnCount = (typeof VERTICAL_COLUMN_OPTIONS)[number];
export type HorizontalRowCount = (typeof HORIZONTAL_ROW_OPTIONS)[number];

/** Body padding (p-1.5 = 6px per side) plus the 1.5px window border on both sides. */
export const WIDGET_CHROME_WIDTH = 12 + 3;
/** Rendered one-column width: Chromium rounds the 1.5 px border to one device pixel per side. */
export const WIDGET_SINGLE_COLUMN_WIDTH = 114;
/** Small-screen floor used only by the monitor-filling single-row preset. */
export const SINGLE_ROW_MIN_TILE_SIZE = 24;

/**
 * Window width that makes every module exactly SQUARE_BASE_SIZE wide at the
 * given column count: the fixed layouts use it so 2 columns is 221 px and
 * 3 columns is the classic 327 px.
 */
export function getWindowWidthForColumns(columns: number): number {
  const cols = Math.max(1, Math.round(columns));
  return cols * SQUARE_BASE_SIZE + (cols - 1) * TILE_GAP + WIDGET_CHROME_WIDTH;
}

/** The compact preset accounts for the browser's rendered one-pixel side borders. */
export function getVerticalPresetWidth(columns: number): number {
  return columns === 1 ? WIDGET_SINGLE_COLUMN_WIDTH : getWindowWidthForColumns(columns);
}

/** Default window width: three 100 px squares, their gaps and the window chrome. */
export const WIDGET_DEFAULT_WIDTH = getWindowWidthForColumns(VERTICAL_COLUMNS);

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
  calendar: 2,
  monthCalendar: 1,
  privacy: 1,
  disks: 4,
  streamDeck: 2,
  virtualDesktops: 1,
  sensorStatus: 1,
};

export function getModuleColSpan(moduleId: ModuleId, gridColumns: number): number {
  const columns = Math.max(1, gridColumns);
  const isWide = moduleId === "disks" || moduleId === "streamDeck";
  return Math.min(isWide ? 2 : 1, columns);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Width the widget may take in a viewport: it keeps its own measure instead of
 * stretching to the window, so the default squares stay exactly 100 px.
 */
export function clampWindowWidthToViewport(
  width: number,
  viewportWidth: number,
  minWidth = WIDGET_MIN_WIDTH,
): number {
  const maxWidth = Math.max(minWidth, viewportWidth - 16);
  return Math.max(minWidth, Math.min(width, maxWidth));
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

/**
 * Vertical mode keeps the columns chosen by the fixed layout (two or three)
 * and only drops to one when the window is too narrow for the minimum square.
 */
export function getVerticalColumns(
  containerWidth: number,
  maxColumns: number = VERTICAL_COLUMNS,
  gap = TILE_GAP,
  minTile = MIN_TILE_SIZE,
): number {
  const maxCols = Math.floor((containerWidth + gap) / (minTile + gap));
  return Math.max(1, Math.min(Math.max(1, maxColumns), maxCols));
}

/**
 * Square side that fills the available width exactly: dragging the window
 * border grows or shrinks every module and its text in proportion, leaving no
 * empty space inside the frame.
 */
export function getTileSize(
  containerWidth: number,
  columns: number,
  gap = TILE_GAP,
  maxTile = MAX_TILE_SIZE,
  minTile = MIN_TILE_SIZE,
): number {
  const cols = Math.max(1, columns);
  const raw = Math.floor((containerWidth - gap * (cols - 1)) / cols);
  const minimum = Math.max(1, minTile);
  return Math.round(clamp(raw, minimum, Math.max(minimum, maxTile)));
}

/** Fit the single-row preset to the actual monitor instead of forcing a fixed content width. */
export function getSingleRowTileSize(containerWidth: number, columns: number): number {
  return getTileSize(containerWidth, columns, TILE_GAP, MAX_TILE_SIZE, SINGLE_ROW_MIN_TILE_SIZE);
}

/** Proportional factor applied to a module's contents (text, gauges, spacing). */
export function getModuleScale(tileSize: number): number {
  return tileSize / SQUARE_BASE_SIZE;
}

/** Calendario stands one square wide and two tall; Rete is a single square. */
export function getModuleRowSpan(moduleId: ModuleId): number {
  return moduleId === "disks" || moduleId === "calendar" ? 2 : 1;
}

export function getModuleDimensions(moduleId: ModuleId, tileSize = SQUARE_BASE_SIZE) {
  const isWide = moduleId === "disks" || moduleId === "streamDeck";
  return {
    width: (isWide ? 2 : 1) * tileSize,
    height: getModuleRowSpan(moduleId) * tileSize,
  };
}

/**
 * First free cell in reading order where a module's whole footprint fits.
 * Used so a 2x2 module never leaves a hole in the middle of the group.
 */
function findFreeCell(
  occupied: Set<string>,
  columns: number,
  span: number,
  rowSpan: number,
  maxRow: number,
): { row: number; col: number } {
  for (let row = 1; row <= maxRow + rowSpan; row += 1) {
    for (let col = 1; col + span - 1 <= columns; col += 1) {
      let fits = true;
      for (let r = 0; r < rowSpan && fits; r += 1) {
        for (let c = 0; c < span && fits; c += 1) {
          if (occupied.has(`${row + r}:${col + c}`)) fits = false;
        }
      }
      if (fits) return { row, col };
    }
  }
  return { row: maxRow + 1, col: 1 };
}

/**
 * Vertical packing: modules keep the saved order and each one takes the first
 * free cell, so a 2x2 module does not leave an empty square in the middle of
 * the group. A final pass pulls every module up into any hole left above it by
 * a taller neighbour (Calendario is 1x2), so only the last row can
 * end short.
 */
export function getVerticalLayout(ids: ModuleId[], columns: number): HorizontalLayout {
  const cols = Math.max(1, columns);
  const placements = new Map<ModuleId, HorizontalPlacement>();
  const occupied = new Set<string>();
  let maxRow = 1;
  ids.forEach((id) => {
    const span = getModuleColSpan(id, cols);
    const rowSpan = getModuleRowSpan(id);
    const { row, col } = findFreeCell(occupied, cols, span, rowSpan, maxRow);
    placements.set(id, { row, col, span, rowSpan });
    for (let r = 0; r < rowSpan; r += 1) {
      for (let c = 0; c < span; c += 1) occupied.add(`${row + r}:${col + c}`);
    }
    maxRow = Math.max(maxRow, row + rowSpan - 1);
  });
  const compacted = compactUpwards(placements);
  let rows = 1;
  for (const p of compacted.values()) rows = Math.max(rows, p.row + p.rowSpan - 1);
  return { placements: compacted, rows, columns: cols };
}

/**
 * Gravity pass: a module moves to the highest row whose whole footprint is
 * still free in its own columns. Modules are visited in saved order, so only
 * already-placed neighbours hold a cell and no module ever jumps over another.
 */
function compactUpwards(placements: Map<ModuleId, HorizontalPlacement>): Map<ModuleId, HorizontalPlacement> {
  const occupied = new Set<string>();
  const compacted = new Map<ModuleId, HorizontalPlacement>();
  for (const [id, p] of placements) {
    let row = p.row;
    const fitsAbove = (candidate: number) =>
      Array.from({ length: p.rowSpan }, (_, r) =>
        Array.from({ length: p.span }, (_, c) => !occupied.has(`${candidate + r}:${p.col + c}`)).every(Boolean)
      ).every(Boolean);
    while (row > 1 && fitsAbove(row - 1)) row -= 1;
    for (let r = 0; r < p.rowSpan; r += 1) {
      for (let c = 0; c < p.span; c += 1) occupied.add(`${row + r}:${p.col + c}`);
    }
    compacted.set(id, { ...p, row });
  }
  return compacted;
}

export const HORIZONTAL_ROWS = 2;

export interface HorizontalPlacement {
  row: number;
  col: number;
  span: number;
  rowSpan: number;
}

export interface HorizontalLayout {
  placements: Map<ModuleId, HorizontalPlacement>;
  rows: number;
  columns: number;
}

/**
 * In orizzontale i moduli si dispongono sulle due righe di default: la prima
 * riga prende metà degli slot singoli, la seconda il resto. Stream Deck
 * occupa due colonne; Dischi occupa due colonne e le due righe insieme,
 * evitando sovrapposizioni anche dopo il riordino.
 */
export function getHorizontalLayout(
  ids: ModuleId[],
  rows = HORIZONTAL_ROWS,
): HorizontalLayout {
  const safeRows = Math.max(1, rows);
  if (safeRows === 1) {
    const placements = new Map<ModuleId, HorizontalPlacement>();
    let column = 1;
    for (const id of ids) {
      const span = getModuleColSpan(id, 2);
      // One CSS row: tall modules keep their 100x200 footprint without creating
      // an implicit second grid row, while short modules align at the top.
      placements.set(id, { row: 1, col: column, span, rowSpan: 1 });
      column += span;
    }
    return { placements, rows: 1, columns: Math.max(1, column - 1) };
  }
  const spans = ids.map((id) => getModuleColSpan(id, 2));
  const total = spans.reduce((sum, span, index) => sum + (getModuleRowSpan(ids[index]!) === 1 ? span : 0), 0);
  const perRow = Math.max(1, Math.ceil(total / safeRows));
  const placements = new Map<ModuleId, HorizontalPlacement>();
  let row = 1;
  let used = 0;
  let col = 1;
  let columns = 1;
  const occupied = new Set<string>();
  ids.forEach((id, index) => {
    const span = spans[index] ?? 1;
    if (getModuleRowSpan(id) === 1 && row < safeRows && used > 0 && used + span > perRow) {
      row += 1;
      used = 0;
      col = 1;
    }
    const rowSpan = getModuleRowSpan(id);
    const targetRow = rowSpan > 1 ? 1 : row;
    let targetCol = rowSpan > 1 ? columns + 1 : col;
    const fits = (candidate: number) => Array.from({ length: rowSpan }, (_, r) =>
      Array.from({ length: span }, (_, c) => !occupied.has(`${targetRow + r}:${candidate + c}`)).every(Boolean)
    ).every(Boolean);
    while (!fits(targetCol)) targetCol += 1;
    placements.set(id, { row: targetRow, col: targetCol, span, rowSpan });
    for (let r = 0; r < rowSpan; r += 1) {
      for (let c = 0; c < span; c += 1) occupied.add(`${targetRow + r}:${targetCol + c}`);
    }
    if (rowSpan === 1) {
      used += span;
      col = targetCol + span;
    }
    columns = Math.max(columns, targetCol + span - 1);
  });
  return { placements, rows: safeRows, columns };
}

/**
 * Width the horizontal window takes at the given row count so every module
 * stays a 100 px square: more rows means fewer columns and a narrower window.
 */
export function getHorizontalPresetWidth(ids: ModuleId[], rows: number): number {
  return getWindowWidthForColumns(getHorizontalLayout(ids, rows).columns);
}