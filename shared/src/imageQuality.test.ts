import { describe, expect, it } from 'vitest';
import {
  QUALITY_THRESHOLDS,
  evaluateQuality,
  handCoversFace,
  measureLuminance,
  regionBrightness,
  toLuminance,
} from './imageQuality';

const solid = (width: number, height: number, value: number) =>
  new Uint8Array(width * height).fill(value);

const checkerboard = (width: number, height: number) => {
  const pixels = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      pixels[y * width + x] = (x + y) % 2 === 0 ? 40 : 220;
    }
  }
  return pixels;
};

const good = {
  brightness: QUALITY_THRESHOLDS.minBrightness + 40,
  sharpness: QUALITY_THRESHOLDS.minSharpness + 100,
  faceCount: 1,
};

describe('toLuminance', () => {
  it('turns RGBA pixels into one brightness value per pixel', () => {
    const rgba = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]);
    expect(Array.from(toLuminance(rgba))).toEqual([255, 0]);
  });
});

describe('measureLuminance', () => {
  it('reports the average brightness', () => {
    expect(measureLuminance(solid(10, 10, 30), 10, 10).brightness).toBe(30);
  });

  it('reports zero sharpness for a flat image', () => {
    expect(measureLuminance(solid(10, 10, 128), 10, 10).sharpness).toBe(0);
  });

  it('reports high sharpness for an image full of edges', () => {
    const { sharpness } = measureLuminance(checkerboard(10, 10), 10, 10);
    expect(sharpness).toBeGreaterThan(QUALITY_THRESHOLDS.minSharpness);
  });
});

describe('evaluateQuality', () => {
  it('finds no problem with a bright, sharp photo of one face', () => {
    expect(evaluateQuality(good)).toEqual([]);
  });

  it('flags a dark photo', () => {
    expect(
      evaluateQuality({ ...good, brightness: QUALITY_THRESHOLDS.minBrightness - 1 }),
    ).toContain('TOO_DARK');
  });

  it('flags a blurry photo', () => {
    expect(evaluateQuality({ ...good, sharpness: QUALITY_THRESHOLDS.minSharpness - 1 })).toContain(
      'TOO_BLURRY',
    );
  });

  it('does not call a dark photo blurry, because darkness hides detail', () => {
    expect(evaluateQuality({ ...good, brightness: 5, sharpness: 0 })).toEqual(['TOO_DARK']);
  });

  it('flags no face and more than one face separately', () => {
    expect(evaluateQuality({ ...good, faceCount: 0 })).toEqual(['NO_FACE']);
    expect(evaluateQuality({ ...good, faceCount: 2 })).toEqual(['MULTIPLE_FACES']);
  });

  it('skips the face check when the face detector could not run', () => {
    expect(evaluateQuality({ ...good, faceCount: null })).toEqual([]);
  });
});

describe('face placement', () => {
  const centred = { x: 0.3, y: 0.26, width: 0.4, height: 0.4 };
  const withFace = (face: typeof centred) => evaluateQuality({ ...good, faceCount: 1, face });

  it('accepts a face sitting in the oval', () => {
    expect(withFace(centred)).toEqual([]);
  });

  it('asks a tiny face to come closer', () => {
    expect(withFace({ x: 0.45, y: 0.4, width: 0.1, height: 0.1 })).toEqual(['FACE_TOO_FAR']);
  });

  it('asks a face filling the frame to move back, without also calling it cut off', () => {
    expect(withFace({ x: -0.05, y: 0.05, width: 0.9, height: 0.9 })).toEqual(['FACE_TOO_CLOSE']);
  });

  it('flags a face that runs off the edge', () => {
    expect(withFace({ x: 0.75, y: 0.3, width: 0.35, height: 0.35 })).toEqual(['FACE_CUT_OFF']);
  });

  it('flags a face that is inside the frame but away from the oval', () => {
    expect(withFace({ x: 0.05, y: 0.3, width: 0.3, height: 0.3 })).toEqual(['FACE_OFF_CENTRE']);
  });

  it('skips placement when the face box is unknown', () => {
    expect(evaluateQuality({ ...good, faceCount: 1, face: null })).toEqual([]);
  });
});

describe('lighting', () => {
  it('flags an overexposed photo', () => {
    expect(evaluateQuality({ ...good, brightness: QUALITY_THRESHOLDS.maxBrightness + 1 })).toEqual([
      'TOO_BRIGHT',
    ]);
  });

  it('flags a dark face against a bright background', () => {
    expect(evaluateQuality({ ...good, faceBrightness: 30 })).toEqual(['BACKLIT']);
  });

  it('flags a face that is dim even when the room looks fine', () => {
    expect(evaluateQuality({ ...good, faceBrightness: 95 })).toEqual(['BACKLIT']);
    expect(evaluateQuality({ ...good, faceBrightness: 125 })).toEqual([]);
  });

  it('measures brightness inside the face box only', () => {
    const luma = new Uint8Array(100).fill(200);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) luma[y * 10 + x] = 20;
    expect(regionBrightness(luma, 10, 10, { x: 0, y: 0, width: 0.5, height: 0.5 })).toBe(20);
  });
});

describe('covered face', () => {
  const face = { x: 0.3, y: 0.3, width: 0.4, height: 0.4 };
  const handAt = (x: number, y: number) =>
    Array.from({ length: 21 }, (_, i) => ({
      x: x + (i % 5) * 0.02,
      y: y + Math.floor(i / 5) * 0.02,
    }));

  it('sees a hand over the face', () => {
    expect(handCoversFace(face, [handAt(0.4, 0.5)])).toBe(true);
  });

  it('ignores a hand away from the face', () => {
    expect(handCoversFace(face, [handAt(0.0, 0.8)])).toBe(false);
  });

  it('ignores a fingertip that only just touches the face', () => {
    const hand = handAt(0.0, 0.8);
    hand[0] = { x: 0.35, y: 0.35 };
    expect(handCoversFace(face, [hand])).toBe(false);
  });

  it('asks the customer to uncover their face', () => {
    expect(evaluateQuality({ ...good, faceCount: 1, faceCovered: true })).toEqual(['FACE_COVERED']);
  });
});
