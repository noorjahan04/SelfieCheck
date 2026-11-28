import {
  FACE_GUIDE,
  QUALITY_THRESHOLDS,
  type RiskLevel,
  type RiskReason,
} from '@selfiecheck/shared';

export interface RiskSignals {
  duplicate: { reference: string; distance: number } | null;
  faceCount: number | null;
  faceScore: number | null;
  faceCovered: boolean | null;
  brightness: number;
  sharpness: number;
  secondsToSubmit: number | null;
  attempts: number;
  recentFromSameIp: number;
}

export interface RiskAssessment {
  score: number;
  level: RiskLevel;
  reasons: RiskReason[];
}

export const RISK_LEVEL_THRESHOLDS = { MEDIUM: 25, HIGH: 60 };

export const RISK_RULES = {
  identicalPhotoMaxDistance: 4,
  similarPhotoMaxDistance: 10,
  fastSubmitSeconds: 8,
  manyRetries: 5,
  manyFromSameIp: 5,
};

type Rule = (signals: RiskSignals) => RiskReason | null;

const rules: Rule[] = [
  ({ duplicate }) => {
    if (!duplicate) return null;
    if (duplicate.distance <= RISK_RULES.identicalPhotoMaxDistance) {
      return {
        code: 'DUPLICATE_SELFIE',
        message: `Same photo as ${duplicate.reference}`,
        points: 60,
      };
    }
    if (duplicate.distance <= RISK_RULES.similarPhotoMaxDistance) {
      return {
        code: 'SIMILAR_SELFIE',
        message: `Very similar photo to ${duplicate.reference}`,
        points: 35,
      };
    }
    return null;
  },
  ({ faceCount }) => {
    if (faceCount === null) {
      return {
        code: 'FACE_CHECK_SKIPPED',
        message: "Face check could not run on the customer's device",
        points: 15,
      };
    }
    if (faceCount !== 1) {
      return {
        code: 'FACE_CHECK_FAILED',
        message: `Face check found ${faceCount} faces but the photo was still sent`,
        points: 40,
      };
    }
    return null;
  },
  ({ faceCount, faceCovered }) =>
    faceCount === 1 && faceCovered
      ? {
          code: 'FACE_COVERED',
          message: 'A hand or object seems to cover part of the face',
          points: 45,
        }
      : null,
  ({ faceCount, faceScore }) =>
    faceCount === 1 && faceScore !== null && faceScore < FACE_GUIDE.minClearScore
      ? {
          code: 'FACE_UNCLEAR',
          message: `Face check was unsure the face is clear (${Math.round(faceScore * 100)}% confident). It may be covered or turned away`,
          points: 25,
        }
      : null,
  ({ brightness }) =>
    brightness < QUALITY_THRESHOLDS.lowBrightness
      ? { code: 'LOW_LIGHT', message: `Photo is quite dark (${brightness}/255)`, points: 10 }
      : null,
  ({ sharpness }) =>
    sharpness < QUALITY_THRESHOLDS.lowSharpness
      ? { code: 'SLIGHT_BLUR', message: 'Photo is a little blurry', points: 10 }
      : null,
  ({ secondsToSubmit }) =>
    secondsToSubmit !== null && secondsToSubmit < RISK_RULES.fastSubmitSeconds
      ? {
          code: 'FAST_SUBMIT',
          message: `Sent ${secondsToSubmit} second${secondsToSubmit === 1 ? '' : 's'} after opening the link (unusually fast)`,
          points: 20,
        }
      : null,
  ({ attempts }) =>
    attempts >= RISK_RULES.manyRetries
      ? {
          code: 'MANY_RETRIES',
          message: `Needed ${attempts} tries to get a usable photo`,
          points: 15,
        }
      : null,
  ({ recentFromSameIp }) =>
    recentFromSameIp >= RISK_RULES.manyFromSameIp
      ? {
          code: 'MANY_FROM_IP',
          message: `${recentFromSameIp} other selfies from the same network in the last hour`,
          points: 25,
        }
      : null,
];

function levelFor(score: number): RiskLevel {
  if (score >= RISK_LEVEL_THRESHOLDS.HIGH) return 'HIGH';
  if (score >= RISK_LEVEL_THRESHOLDS.MEDIUM) return 'MEDIUM';
  return 'LOW';
}

export function scoreRisk(signals: RiskSignals): RiskAssessment {
  const reasons = rules
    .map((rule) => rule(signals))
    .filter((reason): reason is RiskReason => reason !== null)
    .sort((a, b) => b.points - a.points);
  const score = Math.min(
    100,
    reasons.reduce((total, reason) => total + reason.points, 0),
  );

  return {
    score,
    level: levelFor(score),
    reasons:
      reasons.length > 0
        ? reasons
        : [{ code: 'NO_SIGNALS', message: 'No risk signals found', points: 0 }],
  };
}
