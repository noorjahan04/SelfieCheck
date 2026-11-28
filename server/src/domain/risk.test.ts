import { describe, expect, it } from 'vitest';
import { RISK_LEVEL_THRESHOLDS, scoreRisk, type RiskSignals } from './risk';

const clean: RiskSignals = {
  duplicate: null,
  faceCount: 1,
  faceScore: 0.95,
  faceCovered: false,
  brightness: 130,
  sharpness: 200,
  secondsToSubmit: 40,
  attempts: 1,
  recentFromSameIp: 0,
};

const codes = (signals: Partial<RiskSignals>) =>
  scoreRisk({ ...clean, ...signals }).reasons.map((reason) => reason.code);

describe('scoreRisk', () => {
  it('rates a clean submission low and says why', () => {
    const result = scoreRisk(clean);
    expect(result.level).toBe('LOW');
    expect(result.score).toBe(0);
    expect(result.reasons).toEqual([
      { code: 'NO_SIGNALS', message: 'No risk signals found', points: 0 },
    ]);
  });

  it('rates the same photo as another submission high and names it', () => {
    const result = scoreRisk({ ...clean, duplicate: { reference: 'SC-0921', distance: 0 } });
    expect(result.level).toBe('HIGH');
    expect(result.reasons[0].message).toBe('Same photo as SC-0921');
  });

  it('flags a very similar photo less strongly than an identical one', () => {
    const identical = scoreRisk({ ...clean, duplicate: { reference: 'SC-0001', distance: 2 } });
    const similar = scoreRisk({ ...clean, duplicate: { reference: 'SC-0001', distance: 9 } });
    expect(similar.reasons[0].code).toBe('SIMILAR_SELFIE');
    expect(similar.score).toBeLessThan(identical.score);
  });

  it('ignores photos that are clearly different', () => {
    expect(codes({ duplicate: { reference: 'SC-0001', distance: 30 } })).toEqual(['NO_SIGNALS']);
  });

  it('flags a submission that was far too fast', () => {
    expect(codes({ secondsToSubmit: 3 })).toEqual(['FAST_SUBMIT']);
  });

  it('flags many retries', () => {
    expect(codes({ attempts: 6 })).toEqual(['MANY_RETRIES']);
  });

  it('flags many submissions from the same network', () => {
    expect(codes({ recentFromSameIp: 7 })).toEqual(['MANY_FROM_IP']);
  });

  it('flags a skipped or bypassed face check', () => {
    expect(codes({ faceCount: null })).toEqual(['FACE_CHECK_SKIPPED']);
    expect(codes({ faceCount: 0 })).toEqual(['FACE_CHECK_FAILED']);
  });

  it('flags borderline light and focus as hints', () => {
    expect(codes({ brightness: 70 })).toEqual(['LOW_LIGHT']);
    expect(codes({ sharpness: 40 })).toEqual(['SLIGHT_BLUR']);
  });

  it('adds signals together and caps the score at 100', () => {
    const result = scoreRisk({
      duplicate: { reference: 'SC-0002', distance: 0 },
      faceCount: 0,
      faceScore: null,
      faceCovered: null,
      brightness: 70,
      sharpness: 40,
      secondsToSubmit: 2,
      attempts: 9,
      recentFromSameIp: 10,
    });
    expect(result.score).toBe(100);
    expect(result.level).toBe('HIGH');
  });

  it('turns the score into a level using fixed thresholds', () => {
    const medium = scoreRisk({ ...clean, secondsToSubmit: 2, attempts: 9 });
    expect(medium.score).toBeGreaterThanOrEqual(RISK_LEVEL_THRESHOLDS.MEDIUM);
    expect(medium.score).toBeLessThan(RISK_LEVEL_THRESHOLDS.HIGH);
    expect(medium.level).toBe('MEDIUM');
  });
});

describe('covered or unclear face', () => {
  it('raises a covered face to medium risk and says why', () => {
    const result = scoreRisk({ ...clean, faceCovered: true });
    expect(result.level).toBe('MEDIUM');
    expect(result.reasons[0].message).toBe('A hand or object seems to cover part of the face');
  });

  it('flags a face the detector was unsure about, with the confidence', () => {
    const result = scoreRisk({ ...clean, faceScore: 0.62 });
    expect(result.reasons[0].code).toBe('FACE_UNCLEAR');
    expect(result.reasons[0].message).toContain('62% confident');
  });

  it('reaches high risk when the face is both covered and unclear', () => {
    expect(scoreRisk({ ...clean, faceCovered: true, faceScore: 0.5 }).level).toBe('HIGH');
  });

  it('does not guess when the device could not run the checks', () => {
    expect(codes({ faceCovered: null, faceScore: null })).toEqual(['NO_SIGNALS']);
  });
});
