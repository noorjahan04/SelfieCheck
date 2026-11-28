import {
  QUALITY_THRESHOLDS,
  evaluateQuality,
  handCoversFace,
  innerFaceBox,
  measureLuminance,
  regionBrightness,
  toLuminance,
  type QualityIssue,
} from '@selfiecheck/shared';
import type { Rect } from '../../../lib/zoom';
import { detectFaces, detectHands } from './faceDetector';

const MAX_SIDE = 720;
const JPEG_QUALITY = 0.85;
export const FRAME_ASPECT = 3 / 4;

export interface CapturedPhoto {
  blob: Blob;
  url: string;
  canvas: HTMLCanvasElement;
}

export interface PhotoCheck {
  issues: QualityIssue[];
  faceCount: number | null;
  faceScore: number | null;
  faceCovered: boolean | null;
}

/** Used when the face checker could not run (for example, the model failed to load). */
export const SKIPPED_CHECK: PhotoCheck = {
  issues: [],
  faceCount: null,
  faceScore: null,
  faceCovered: null,
};

function drawRegion(source: CanvasImageSource, area: Rect, width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas is not available');
  context.drawImage(source, area.x, area.y, area.width, area.height, 0, 0, width, height);
  return { canvas, context };
}

export function visibleFrame(video: HTMLVideoElement): Rect {
  const { videoWidth: width, videoHeight: height } = video;
  const cropWidth = width / height > FRAME_ASPECT ? height * FRAME_ASPECT : width;
  const cropHeight = cropWidth / FRAME_ASPECT;
  return {
    x: (width - cropWidth) / 2,
    y: (height - cropHeight) / 2,
    width: cropWidth,
    height: cropHeight,
  };
}

async function toPhoto(canvas: HTMLCanvasElement): Promise<CapturedPhoto> {
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Could not capture the photo'))),
      'image/jpeg',
      JPEG_QUALITY,
    ),
  );
  return { blob, canvas, url: URL.createObjectURL(blob) };
}

export function captureFrame(video: HTMLVideoElement): Promise<CapturedPhoto> {
  const area = visibleFrame(video);
  const scale = Math.min(1, MAX_SIDE / Math.max(area.width, area.height));
  const { canvas } = drawRegion(
    video,
    area,
    Math.round(area.width * scale),
    Math.round(area.height * scale),
  );
  return toPhoto(canvas);
}

export function cropPhoto(source: HTMLCanvasElement, area: Rect): Promise<CapturedPhoto> {
  return toPhoto(drawRegion(source, area, area.width, area.height).canvas);
}

async function analyse(
  source: CanvasImageSource,
  area: Rect,
  { live }: { live: boolean },
): Promise<PhotoCheck> {
  const width = QUALITY_THRESHOLDS.analysisWidth;
  const height = Math.round((area.height * width) / area.width);
  const { canvas, context } = drawRegion(source, area, width, height);
  const luma = toLuminance(context.getImageData(0, 0, width, height).data);
  const metrics = measureLuminance(luma, width, height);
  const [faces, hands] = await Promise.all([detectFaces(canvas), detectHands(canvas)]);
  const faceCount = faces?.length ?? null;
  const face = faces?.length === 1 ? faces[0] : null;
  const faceCovered = face && hands ? handCoversFace(face, hands) : null;
  const issues = evaluateQuality({
    ...metrics,
    sharpness: live ? Number.POSITIVE_INFINITY : metrics.sharpness,
    faceCount,
    face,
    faceBrightness: face ? regionBrightness(luma, width, height, innerFaceBox(face)) : null,
    faceCovered,
  });
  return { faceCount, faceScore: face?.score ?? null, faceCovered, issues };
}

export function checkPhoto(photo: HTMLCanvasElement): Promise<PhotoCheck> {
  return analyse(photo, { x: 0, y: 0, width: photo.width, height: photo.height }, { live: false });
}

export function checkLiveFrame(video: HTMLVideoElement): Promise<PhotoCheck> {
  return analyse(video, visibleFrame(video), { live: true });
}
