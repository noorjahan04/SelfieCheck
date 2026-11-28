import type { FaceDetector, HandLandmarker } from '@mediapipe/tasks-vision';
import type { FaceBox, HandPoint } from '@selfiecheck/shared';

const WASM_PATH = '/mediapipe/wasm';
const FACE_MODEL = '/models/blaze_face_short_range.tflite';
const HAND_MODEL = '/models/hand_landmarker.task';

export interface DetectedFace extends FaceBox {
  score: number;
}

interface Detectors {
  face: FaceDetector | null;
  hands: HandLandmarker | null;
}

let detectorsPromise: Promise<Detectors> | null = null;

async function createDetectors(): Promise<Detectors> {
  try {
    const { FaceDetector, FilesetResolver, HandLandmarker } = await import(
      '@mediapipe/tasks-vision'
    );
    const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
    const [face, hands] = await Promise.all([
      FaceDetector.createFromOptions(vision, {
        baseOptions: { modelAssetPath: FACE_MODEL, delegate: 'CPU' },
        runningMode: 'IMAGE',
        minDetectionConfidence: 0.5,
      }).catch(() => null),
      HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: HAND_MODEL, delegate: 'CPU' },
        runningMode: 'IMAGE',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
      }).catch(() => null),
    ]);
    return { face, hands };
  } catch {
    return { face: null, hands: null };
  }
}

export function preloadDetectors(): Promise<Detectors> {
  detectorsPromise ??= createDetectors();
  return detectorsPromise;
}

export async function detectFaces(image: HTMLCanvasElement): Promise<DetectedFace[] | null> {
  const { face } = await preloadDetectors();
  if (!face) return null;
  try {
    return face.detect(image).detections.flatMap(({ boundingBox, categories }) =>
      boundingBox
        ? [
            {
              x: boundingBox.originX / image.width,
              y: boundingBox.originY / image.height,
              width: boundingBox.width / image.width,
              height: boundingBox.height / image.height,
              score: categories[0]?.score ?? 0,
            },
          ]
        : [],
    );
  } catch {
    return null;
  }
}

export async function detectHands(image: HTMLCanvasElement): Promise<HandPoint[][] | null> {
  const { hands } = await preloadDetectors();
  if (!hands) return null;
  try {
    return hands.detect(image).landmarks.map((points) => points.map(({ x, y }) => ({ x, y })));
  } catch {
    return null;
  }
}
