import { INITIAL_ZOOM, ZOOM_LIMITS, clampOffset, panBy, visibleRegion, zoomAt } from './zoom';

const size = { width: 400, height: 600 };
const centre = { x: 0, y: 0 };

describe('zoomAt', () => {
  it('zooms around the centre without moving the image', () => {
    expect(zoomAt(INITIAL_ZOOM, 2, centre, size)).toEqual({ scale: 2, offset: { x: 0, y: 0 } });
  });

  it('keeps the point under the finger in place', () => {
    const focus = { x: 100, y: 50 };
    const zoomed = zoomAt(INITIAL_ZOOM, 2, focus, size);
    expect(zoomed.offset).toEqual({ x: -100, y: -50 });
  });

  it('never zooms beyond the limits', () => {
    expect(zoomAt(INITIAL_ZOOM, 50, centre, size).scale).toBe(ZOOM_LIMITS.max);
    expect(zoomAt(INITIAL_ZOOM, 0.1, centre, size).scale).toBe(ZOOM_LIMITS.min);
  });

  it('recentres the image when zooming back out', () => {
    const zoomed = { scale: 3, offset: { x: 300, y: -200 } };
    expect(zoomAt(zoomed, 1, { x: 150, y: 150 }, size).offset).toEqual({ x: 0, y: 0 });
  });
});

describe('panning', () => {
  it('cannot move an image that is not zoomed', () => {
    expect(panBy(INITIAL_ZOOM, { x: 80, y: 80 }, size).offset).toEqual({ x: 0, y: 0 });
  });

  it('stops at the edge of a zoomed image', () => {
    expect(clampOffset({ x: 999, y: -999 }, 2, size)).toEqual({ x: 200, y: -300 });
  });
});

describe('visibleRegion', () => {
  const image = { width: 720, height: 960 };
  const view = { width: 300, height: 400 };

  it('covers the whole photo when not zoomed', () => {
    expect(visibleRegion(INITIAL_ZOOM, view, image)).toEqual({
      x: 0,
      y: 0,
      width: 720,
      height: 960,
    });
  });

  it('crops to the centre quarter at 2x', () => {
    expect(visibleRegion({ scale: 2, offset: { x: 0, y: 0 } }, view, image)).toEqual({
      x: 180,
      y: 240,
      width: 360,
      height: 480,
    });
  });

  it('follows the pan to the top left corner', () => {
    expect(visibleRegion({ scale: 2, offset: { x: 150, y: 200 } }, view, image)).toEqual({
      x: 0,
      y: 0,
      width: 360,
      height: 480,
    });
  });

  it('ignores the letterbox around a photo that does not fill the frame', () => {
    expect(visibleRegion(INITIAL_ZOOM, { width: 600, height: 400 }, image)).toEqual({
      x: 0,
      y: 0,
      width: 720,
      height: 960,
    });
  });
});
