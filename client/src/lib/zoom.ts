export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface ZoomState {
  scale: number;
  offset: Point;
}

export const ZOOM_LIMITS = { min: 1, max: 5, step: 0.5, doubleTap: 2.5 };

export const INITIAL_ZOOM: ZoomState = { scale: 1, offset: { x: 0, y: 0 } };

export function clampScale(scale: number): number {
  return Math.min(ZOOM_LIMITS.max, Math.max(ZOOM_LIMITS.min, scale));
}

export function clampOffset(offset: Point, scale: number, size: Size): Point {
  const maxX = (size.width * (scale - 1)) / 2;
  const maxY = (size.height * (scale - 1)) / 2;
  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
}

export function zoomAt(state: ZoomState, nextScale: number, focus: Point, size: Size): ZoomState {
  const scale = clampScale(nextScale);
  const ratio = scale / state.scale;
  const offset = {
    x: focus.x - (focus.x - state.offset.x) * ratio,
    y: focus.y - (focus.y - state.offset.y) * ratio,
  };
  return { scale, offset: clampOffset(offset, scale, size) };
}

export function panBy(state: ZoomState, delta: Point, size: Size): ZoomState {
  return {
    scale: state.scale,
    offset: clampOffset(
      { x: state.offset.x + delta.x, y: state.offset.y + delta.y },
      state.scale,
      size,
    ),
  };
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function visibleRegion(state: ZoomState, view: Size, image: Size): Rect {
  const fit = Math.min(view.width / image.width, view.height / image.height);
  const shown = { width: image.width * fit, height: image.height * fit };
  const toImage = (value: number, offset: number, shownSide: number) =>
    Math.min(shownSide, Math.max(0, (value - offset) / state.scale + shownSide / 2)) / fit;
  const left = toImage(-view.width / 2, state.offset.x, shown.width);
  const right = toImage(view.width / 2, state.offset.x, shown.width);
  const top = toImage(-view.height / 2, state.offset.y, shown.height);
  const bottom = toImage(view.height / 2, state.offset.y, shown.height);
  return {
    x: Math.round(left),
    y: Math.round(top),
    width: Math.round(right - left),
    height: Math.round(bottom - top),
  };
}
