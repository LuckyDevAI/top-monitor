export type ResizeEdge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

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

export const WIDGET_MIN_WIDTH = 260;
export const WIDGET_MAX_WIDTH = 1400;
export const WIDGET_MIN_HEIGHT = 170;
export const WIDGET_DEFAULT_WIDTH = 620;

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
  if (containerWidth >= 960) return 5;
  if (containerWidth >= 740) return 4;
  if (containerWidth >= 510) return 3;
  if (containerWidth >= 330) return 2;
  return 1;
}