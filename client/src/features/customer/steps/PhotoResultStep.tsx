import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CropIcon from '@mui/icons-material/Crop';
import ReplayIcon from '@mui/icons-material/Replay';
import SendIcon from '@mui/icons-material/Send';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  ButtonBase,
  CircularProgress,
  Typography,
} from '@mui/material';
import { QUALITY_MESSAGES, type QualityIssue } from '@selfiecheck/shared';
import { useState } from 'react';
import { makeStyles } from 'tss-react/mui';
import { ImageZoomDialog } from '../../../components/ImageZoomDialog';
import { ActionBar } from '../ActionBar';
import type { CapturedPhoto } from '../camera/photo';
import { CropDialog } from './CropDialog';

const useStyles = makeStyles()((theme) => ({
  previewButton: {
    position: 'relative',
    display: 'block',
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    background: '#0b1220',
    boxShadow: '0 10px 30px rgba(15, 23, 42, 0.18)',
  },
  preview: { display: 'block', width: '100%', maxHeight: '52dvh', objectFit: 'contain' },
  zoomBadge: {
    position: 'absolute',
    right: theme.spacing(1.5),
    bottom: theme.spacing(1.5),
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.5),
    padding: theme.spacing(0.75, 1.25),
    borderRadius: 999,
    color: '#fff',
    background: 'rgba(15, 23, 42, 0.75)',
    fontSize: '0.875rem',
    fontWeight: 600,
  },
  checking: { display: 'flex', alignItems: 'center', gap: theme.spacing(1.5) },
  issues: { margin: 0, paddingLeft: theme.spacing(2.5), display: 'grid', gap: theme.spacing(0.75) },
}));

interface PhotoResultStepProps {
  photo: CapturedPhoto;
  onCrop: (photo: CapturedPhoto) => void;
  issues: QualityIssue[] | null;
  sending: boolean;
  sendError: string | null;
  onRetake: () => void;
  onSend: () => void;
}

export function PhotoResultStep({
  photo,
  onCrop,
  issues,
  sending,
  sendError,
  onRetake,
  onSend,
}: PhotoResultStepProps) {
  const { classes } = useStyles();
  const [zoomOpen, setZoomOpen] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const photoUrl = photo.url;
  const checking = issues === null;
  const hasIssues = !checking && issues.length > 0;

  return (
    <>
      <div>
        <Typography variant="h1" gutterBottom>
          Check your photo
        </Typography>
        <Typography color="text.secondary">
          Tap the photo to zoom in, or crop it if there is too much background.
        </Typography>
      </div>

      <ButtonBase
        className={classes.previewButton}
        onClick={() => setZoomOpen(true)}
        aria-label="Zoom into your photo"
      >
        <img src={photoUrl} alt="The selfie you just took" className={classes.preview} />
        <span className={classes.zoomBadge} aria-hidden>
          <ZoomInIcon fontSize="small" />
          Tap to zoom
        </span>
      </ButtonBase>

      <Button
        variant="text"
        startIcon={<CropIcon />}
        onClick={() => setCropOpen(true)}
        disabled={sending}
        sx={{ alignSelf: 'flex-start' }}
      >
        Crop photo
      </Button>

      {checking && (
        <Box className={classes.checking} role="status">
          <CircularProgress size={24} aria-hidden />
          <Typography>Checking your photo…</Typography>
        </Box>
      )}

      {hasIssues && (
        <Alert severity="warning" role="alert">
          <AlertTitle>Let's try that again</AlertTitle>
          <ul className={classes.issues}>
            {issues.map((issue) => (
              <li key={issue}>
                <strong>{QUALITY_MESSAGES[issue].title}.</strong> {QUALITY_MESSAGES[issue].fix}
              </li>
            ))}
          </ul>
        </Alert>
      )}

      {!checking && !hasIssues && (
        <Alert severity="success" icon={<CheckCircleIcon />}>
          Looks good! Send it when you are ready.
        </Alert>
      )}

      {sendError && (
        <Alert severity="error" role="alert">
          {sendError}
        </Alert>
      )}

      <ActionBar>
        {!checking && !hasIssues && (
          <Button
            variant="contained"
            size="large"
            startIcon={sending ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
            onClick={onSend}
            disabled={sending}
            fullWidth
          >
            {sending ? 'Sending…' : sendError ? 'Try sending again' : 'Send photo'}
          </Button>
        )}
        <Button
          variant={hasIssues ? 'contained' : 'outlined'}
          size="large"
          startIcon={<ReplayIcon />}
          onClick={onRetake}
          disabled={sending}
          fullWidth
        >
          Take photo again
        </Button>
      </ActionBar>

      {cropOpen && (
        <CropDialog open photo={photo} onClose={() => setCropOpen(false)} onCrop={onCrop} />
      )}

      <ImageZoomDialog
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        src={photoUrl}
        alt="The selfie you just took"
        title="Your photo"
      />
    </>
  );
}
