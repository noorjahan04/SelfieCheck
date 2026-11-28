import sharp from 'sharp';
import { QUALITY_THRESHOLDS, measureLuminance, type ImageMetrics } from '@selfiecheck/shared';
import { HASH_HEIGHT, HASH_WIDTH, differenceHash } from '../domain/imageHash';
import { AppError } from '../errors';

export interface PreparedSelfie extends ImageMetrics {
  jpeg: Buffer;
  hash: string;
}

const STORED_MAX_SIZE = 720;

async function normalise(input: Buffer): Promise<Buffer> {
  try {
    return await sharp(input, { failOn: 'error' })
      .rotate()
      .resize({
        width: STORED_MAX_SIZE,
        height: STORED_MAX_SIZE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  } catch {
    throw new AppError(
      400,
      'PHOTO_UNREADABLE',
      'We could not read that photo. Please take it again.',
    );
  }
}

export async function prepareSelfie(input: Buffer): Promise<PreparedSelfie> {
  const jpeg = await normalise(input);
  const grey = sharp(jpeg).toColourspace('b-w');

  const analysis = await grey
    .clone()
    .resize({ width: QUALITY_THRESHOLDS.analysisWidth })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const hashPixels = await grey
    .clone()
    .resize(HASH_WIDTH, HASH_HEIGHT, { fit: 'fill' })
    .raw()
    .toBuffer();

  return {
    jpeg,
    hash: differenceHash(hashPixels),
    ...measureLuminance(analysis.data, analysis.info.width, analysis.info.height),
  };
}
