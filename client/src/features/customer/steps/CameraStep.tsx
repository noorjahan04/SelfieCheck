import CameraIcon from '@mui/icons-material/Camera';
import { Alert, AlertTitle, Box, Button, CircularProgress, Typography } from '@mui/material';
import { QUALITY_MESSAGES, type QualityIssue } from '@selfiecheck/shared';
import { useEffect, useState } from 'react';
import { makeStyles } from 'tss-react/mui';
import { ActionBar } from '../ActionBar';
import { preloadDetectors } from '../camera/faceDetector';
import {
  SKIPPED_CHECK,
  captureFrame,
  checkPhoto,
  type CapturedPhoto,
  type PhotoCheck,
} from '../camera/photo';
import { useCamera } from '../camera/useCamera';
import { useLiveCheck } from '../camera/useLiveCheck';
import { CameraHelp } from './CameraHelp';

const useStyles = makeStyles()((theme) => ({
  frame: {
    position: 'relative',
    width: 'min(100%, calc(62dvh * 3 / 4))',
    aspectRatio: '3 / 4',
    marginInline: 'auto',
    background: '#0b1220',
    borderRadius: 20,
    overflow: 'hidden',
    boxShadow: '0 10px 30px rgba(15, 23, 42, 0.18)',
  },
  video: { width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' },
  oval: {
    position: 'absolute',
    left: '50%',
    top: '46%',
    width: '58%',
    aspectRatio: '3 / 4',
    transform: 'translate(-50%, -50%)',
    borderRadius: '50%',
    border: '2px solid rgba(255, 255, 255, 0.95)',
    boxShadow: '0 0 0 9999px rgba(11, 18, 32, 0.6), 0 0 12px rgba(255, 255, 255, 0.25)',
    pointerEvents: 'none',
    transition: 'border-color 200ms ease, box-shadow 200ms ease',
  },
  ovalGood: { borderColor: '#22c55e', boxShadow: '0 0 0 9999px rgba(11, 18, 32, 0.6), 0 0 14px rgba(34, 197, 94, 0.55)' },
  ovalBad: { borderColor: '#f59e0b' },
  hint: {
    position: 'absolute',
    left: '50%',
    bottom: theme.spacing(2),
    transform: 'translateX(-50%)',
    padding: theme.spacing(0.75, 1.5),
    borderRadius: 999,
    color: '#fff',
    background: 'rgba(15, 23, 42, 0.7)',
    maxWidth: 'calc(100% - 24px)',
    textAlign: 'center',
    fontSize: '0.875rem',
    fontWeight: 600,
    transition: 'background 200ms ease',
  },
  hintGood: { background: 'rgba(21, 128, 61, 0.9)' },
  hintBad: { background: 'rgba(180, 83, 9, 0.92)' },
  issues: { margin: 0, paddingLeft: theme.spacing(2.5), display: 'grid', gap: theme.spacing(0.75) },
  overlay: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing(1),
    color: '#fff',
    background: '#0b1220',
  },
}));

interface CameraStepProps {
  /** Called every time the customer taps "Take photo", good or bad. */
  onAttempt: () => void;
  /** Called only with a photo that passed the face and quality checks. */
  onCapture: (photo: CapturedPhoto, check: PhotoCheck) => void;
}

export function CameraStep({ onAttempt, onCapture }: CameraStepProps) {
  const { classes, cx } = useStyles();
  const { videoRef, status, error, start, stop } = useCamera();
  const [capturing, setCapturing] = useState(false);
  const [captureFailed, setCaptureFailed] = useState(false);
  const [rejectedIssues, setRejectedIssues] = useState<QualityIssue[]>([]);
  const live = useLiveCheck(videoRef, status === 'ready' && !capturing);
  const liveIssue = live?.issues[0] ?? null;
  const looksGood = live !== null && live.faceCount === 1 && !liveIssue;
  const hint = liveIssue
    ? QUALITY_MESSAGES[liveIssue].live
    : looksGood
      ? 'Perfect, hold still and take the photo'
      : 'Fit your face in the oval';

  useEffect(() => {
    void start();
    void preloadDetectors();
  }, [start]);

  useEffect(() => {
    if (looksGood) setRejectedIssues([]);
  }, [looksGood]);

  const handleCapture = async () => {
    if (!videoRef.current) return;
    onAttempt();
    setCapturing(true);
    setCaptureFailed(false);
    setRejectedIssues([]);
    try {
      const photo = await captureFrame(videoRef.current);
      const check = await checkPhoto(photo.canvas).catch(() => SKIPPED_CHECK);
      if (check.issues.length > 0) {
        // Catch it right here (no face, two people, covered face...) and stay on the camera.
        URL.revokeObjectURL(photo.url);
        setRejectedIssues(check.issues);
        setCapturing(false);
        return;
      }
      stop();
      onCapture(photo, check);
    } catch {
      setCaptureFailed(true);
      setCapturing(false);
    }
  };

  return (
    <>
      <div>
        <Typography variant="h1" gutterBottom>
          Take your selfie
        </Typography>
        <Typography color="text.secondary">
          Put your face inside the oval and look straight at the camera.
        </Typography>
      </div>

      {error ? (
        <CameraHelp error={error} onRetry={() => void start()} />
      ) : (
        <Box className={classes.frame}>
          <video
            ref={videoRef}
            className={classes.video}
            playsInline
            muted
            aria-label="Live camera preview"
          />
          <div
            className={cx(
              classes.oval,
              looksGood && classes.ovalGood,
              liveIssue && classes.ovalBad,
            )}
            aria-hidden
          />
          {status === 'ready' && (
            <span
              className={cx(
                classes.hint,
                looksGood && classes.hintGood,
                liveIssue && classes.hintBad,
              )}
              role="status"
              aria-live="polite"
            >
              {hint}
            </span>
          )}
          {status !== 'ready' && (
            <div className={classes.overlay} role="status">
              <CircularProgress color="inherit" aria-hidden />
              <Typography>Starting camera…</Typography>
            </div>
          )}
        </Box>
      )}

      {rejectedIssues.length > 0 && (
        <Alert severity="error" role="alert">
          <AlertTitle>We could not use that photo</AlertTitle>
          <ul className={classes.issues}>
            {rejectedIssues.map((issue) => (
              <li key={issue}>
                <strong>{QUALITY_MESSAGES[issue].title}.</strong> {QUALITY_MESSAGES[issue].fix}
              </li>
            ))}
          </ul>
        </Alert>
      )}

      {captureFailed && (
        <Typography color="error" role="alert">
          The photo did not work. Please tap Take photo again.
        </Typography>
      )}

      {!error && (
        <ActionBar>
          <Button
            variant="contained"
            size="large"
            startIcon={capturing ? <CircularProgress size={20} color="inherit" /> : <CameraIcon />}
            onClick={() => void handleCapture()}
            disabled={status !== 'ready' || capturing}
            fullWidth
          >
            {capturing ? 'Taking photo…' : 'Take photo'}
          </Button>
        </ActionBar>
      )}
    </>
  );
}
