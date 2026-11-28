export const QUALITY_THRESHOLDS = {
  analysisWidth: 320,
  minBrightness: 75,
  lowBrightness: 95,
  minFaceBrightness: 105,
  minSharpness: 25,
  lowSharpness: 60,
  maxBrightness: 215,
};

export const FACE_GUIDE = {
  centreX: 0.5,
  centreY: 0.46,
  minWidth: 0.3,
  maxWidth: 0.6,
  maxOffsetX: 0.1,
  maxOffsetY: 0.12,
  edge: 0.02,
  minClearScore: 0.8,
  handPointsToCover: 3,
};

export interface FaceBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type QualityIssue =
  | 'NO_FACE'
  | 'MULTIPLE_FACES'
  | 'FACE_COVERED'
  | 'FACE_TOO_FAR'
  | 'FACE_TOO_CLOSE'
  | 'FACE_CUT_OFF'
  | 'FACE_OFF_CENTRE'
  | 'TOO_DARK'
  | 'TOO_BRIGHT'
  | 'BACKLIT'
  | 'TOO_BLURRY';

export const QUALITY_MESSAGES: Record<QualityIssue, { title: string; fix: string; live: string }> =
  {
    NO_FACE: {
      title: "We can't see your face",
      fix: 'Look straight at the camera and keep your whole face inside the oval.',
      live: 'Put your face inside the oval',
    },
    MULTIPLE_FACES: {
      title: 'More than one face',
      fix: 'Make sure only you are in the photo.',
      live: 'Only you in the photo, please',
    },
    FACE_COVERED: {
      title: 'Part of your face is covered',
      fix: 'Move your hand, mask, scarf or anything else away from your face, then try again.',
      live: 'Uncover your face',
    },
    FACE_TOO_FAR: {
      title: 'You are too far away',
      fix: 'Bring the phone closer so your face fills the oval.',
      live: 'Move closer',
    },
    FACE_TOO_CLOSE: {
      title: 'You are too close',
      fix: 'Hold the phone a little further away, or crop less tightly, so there is space around your face.',
      live: 'Move back a little',
    },
    FACE_CUT_OFF: {
      title: 'Part of your face is cut off',
      fix: 'Keep your whole face, from forehead to chin, inside the frame.',
      live: 'Keep your whole face in view',
    },
    FACE_OFF_CENTRE: {
      title: 'Your face is not in the middle',
      fix: 'Move the phone so your face sits in the centre of the oval.',
      live: 'Centre your face in the oval',
    },
    TOO_DARK: {
      title: 'Photo is too dark',
      fix: 'Move somewhere brighter or face a window, then try again.',
      live: 'Too dark, find more light',
    },
    TOO_BRIGHT: {
      title: 'Photo is too bright',
      fix: 'Move out of direct sunlight or away from a bright lamp.',
      live: 'Too bright, avoid direct light',
    },
    BACKLIT: {
      title: 'Your face is too dark',
      fix: 'Face a window or a lamp so the light falls on your face, not behind you, then try again.',
      live: 'Face is too dark, face the light',
    },
    TOO_BLURRY: {
      title: 'Photo is blurry',
      fix: 'Hold your phone still and wait a moment before taking the photo.',
      live: 'Hold still',
    },
  };

export interface ImageMetrics {
  brightness: number;
  sharpness: number;
}

export interface QualityInput extends ImageMetrics {
  faceCount: number | null;
  face?: FaceBox | null;
  faceBrightness?: number | null;
  faceCovered?: boolean | null;
}

export interface HandPoint {
  x: number;
  y: number;
}

export function handCoversFace(face: FaceBox, hands: HandPoint[][]): boolean {
  return hands.some(
    (hand) =>
      hand.filter(
        (point) =>
          point.x >= face.x &&
          point.x <= face.x + face.width &&
          point.y >= face.y &&
          point.y <= face.y + face.height,
      ).length >= FACE_GUIDE.handPointsToCover,
  );
}

export function toLuminance(rgba: ArrayLike<number>): Uint8Array {
  const luma = new Uint8Array(rgba.length / 4);
  for (let i = 0; i < luma.length; i++) {
    const offset = i * 4;
    luma[i] = Math.round(
      0.299 * rgba[offset] + 0.587 * rgba[offset + 1] + 0.114 * rgba[offset + 2],
    );
  }
  return luma;
}

export function measureLuminance(
  luma: ArrayLike<number>,
  width: number,
  height: number,
): ImageMetrics {
  let total = 0;
  for (let i = 0; i < width * height; i++) total += luma[i];

  let sum = 0;
  let sumOfSquares = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const laplacian = luma[i - 1] + luma[i + 1] + luma[i - width] + luma[i + width] - 4 * luma[i];
      sum += laplacian;
      sumOfSquares += laplacian * laplacian;
      count++;
    }
  }
  const mean = count ? sum / count : 0;
  const variance = count ? sumOfSquares / count - mean * mean : 0;

  return {
    brightness: Math.round(total / (width * height)),
    sharpness: Math.round(variance),
  };
}

/** The middle of the face box: skin only, without hair or the background at the corners. */
export function innerFaceBox(box: FaceBox, share = 0.6): FaceBox {
  const width = box.width * share;
  const height = box.height * share;
  return {
    x: box.x + (box.width - width) / 2,
    y: box.y + (box.height - height) / 2,
    width,
    height,
  };
}

export function regionBrightness(
  luma: ArrayLike<number>,
  width: number,
  height: number,
  box: FaceBox,
): number | null {
  const left = Math.max(0, Math.floor(box.x * width));
  const top = Math.max(0, Math.floor(box.y * height));
  const right = Math.min(width, Math.ceil((box.x + box.width) * width));
  const bottom = Math.min(height, Math.ceil((box.y + box.height) * height));
  let total = 0;
  let count = 0;
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      total += luma[y * width + x];
      count++;
    }
  }
  return count ? Math.round(total / count) : null;
}

function placementIssues(face: FaceBox): QualityIssue[] {
  const issues: QualityIssue[] = [];
  const tooClose = face.width > FACE_GUIDE.maxWidth;
  if (tooClose) issues.push('FACE_TOO_CLOSE');
  else if (face.width < FACE_GUIDE.minWidth) issues.push('FACE_TOO_FAR');
  const cutOff =
    face.x < FACE_GUIDE.edge ||
    face.y < FACE_GUIDE.edge ||
    face.x + face.width > 1 - FACE_GUIDE.edge ||
    face.y + face.height > 1 - FACE_GUIDE.edge;
  const offCentre =
    Math.abs(face.x + face.width / 2 - FACE_GUIDE.centreX) > FACE_GUIDE.maxOffsetX ||
    Math.abs(face.y + face.height / 2 - FACE_GUIDE.centreY) > FACE_GUIDE.maxOffsetY;
  if (cutOff && !tooClose) issues.push('FACE_CUT_OFF');
  else if (offCentre && !cutOff) issues.push('FACE_OFF_CENTRE');
  return issues;
}

export function evaluateQuality({
  brightness,
  sharpness,
  faceCount,
  face = null,
  faceBrightness = null,
  faceCovered = null,
}: QualityInput): QualityIssue[] {
  const issues: QualityIssue[] = [];
  if (faceCount === 0) issues.push('NO_FACE');
  if (faceCount !== null && faceCount > 1) issues.push('MULTIPLE_FACES');
  if (faceCount === 1 && faceCovered) issues.push('FACE_COVERED');
  if (faceCount === 1 && face) issues.push(...placementIssues(face));
  if (brightness < QUALITY_THRESHOLDS.minBrightness) issues.push('TOO_DARK');
  else if (brightness > QUALITY_THRESHOLDS.maxBrightness) issues.push('TOO_BRIGHT');
  else if (faceBrightness !== null && faceBrightness < QUALITY_THRESHOLDS.minFaceBrightness) {
    issues.push('BACKLIT');
  } else if (sharpness < QUALITY_THRESHOLDS.minSharpness) issues.push('TOO_BLURRY');
  return issues;
}
