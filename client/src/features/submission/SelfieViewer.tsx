import BrokenImageIcon from '@mui/icons-material/BrokenImage';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import { Button, Paper, Skeleton, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { makeStyles } from 'tss-react/mui';
import { ImageZoomDialog } from '../../components/ImageZoomDialog';
import { ZoomableImage } from '../../components/ZoomableImage';

const useStyles = makeStyles()((theme) => ({
  frame: {
    position: 'relative',
    width: '100%',
    aspectRatio: '3 / 4',
    maxHeight: '72vh',
    background: '#0b1220',
    overflow: 'hidden',
    borderRadius: 16,
    [theme.breakpoints.down('md')]: { maxHeight: '60vh' },
  },
  skeleton: { position: 'absolute', inset: 0, height: '100%', zIndex: 1 },
  failed: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing(1),
    color: '#fff',
    textAlign: 'center',
    padding: theme.spacing(2),
  },
  empty: { padding: theme.spacing(6, 2), textAlign: 'center' },
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing(1),
    flexWrap: 'wrap',
  },
}));

type LoadState = 'loading' | 'loaded' | 'failed';

export function SelfieViewer({ url, alt }: { url: string | null; alt: string }) {
  const { classes } = useStyles();
  const [state, setState] = useState<LoadState>('loading');
  const [attempt, setAttempt] = useState(0);
  const [fullScreen, setFullScreen] = useState(false);

  if (!url) {
    return (
      <Paper variant="outlined" className={classes.empty}>
        <Typography color="text.secondary">No selfie has been submitted yet.</Typography>
      </Paper>
    );
  }

  const src = attempt ? `${url}?retry=${attempt}` : url;

  return (
    <Stack spacing={1}>
      <div className={classes.frame}>
        {state === 'loading' && (
          <Skeleton
            variant="rectangular"
            className={classes.skeleton}
            aria-label="Loading selfie"
          />
        )}
        {state === 'failed' ? (
          <div className={classes.failed} role="alert">
            <BrokenImageIcon aria-hidden />
            <Typography>The selfie did not load.</Typography>
            <Button
              variant="contained"
              onClick={() => {
                setState('loading');
                setAttempt((value) => value + 1);
              }}
            >
              Retry
            </Button>
          </div>
        ) : (
          <ZoomableImage
            key={src}
            src={src}
            alt={alt}
            onLoad={() => setState('loaded')}
            onError={() => setState('failed')}
          />
        )}
      </div>
      <div className={classes.toolbar}>
        <Typography variant="body2" color="text.secondary">
          Scroll or pinch to zoom, drag to move, double-click to reset.
        </Typography>
        <Button
          startIcon={<FullscreenIcon />}
          onClick={() => setFullScreen(true)}
          disabled={state !== 'loaded'}
        >
          Full screen
        </Button>
      </div>
      <ImageZoomDialog
        open={fullScreen}
        onClose={() => setFullScreen(false)}
        src={src}
        alt={alt}
        title={alt}
      />
    </Stack>
  );
}
