import CloseIcon from '@mui/icons-material/Close';
import CropIcon from '@mui/icons-material/Crop';
import {
  Button,
  CircularProgress,
  Dialog,
  IconButton,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useCallback, useState } from 'react';
import { makeStyles } from 'tss-react/mui';
import { ZoomableImage } from '../../../components/ZoomableImage';
import { INITIAL_ZOOM, visibleRegion, type Size, type ZoomState } from '../../../lib/zoom';
import { cropPhoto, type CapturedPhoto } from '../camera/photo';

const MIN_CROP_SIDE = 240;

const useStyles = makeStyles()((theme) => ({
  paper: { background: '#0b1220', color: '#fff' },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(1, 1, 1, 2),
    paddingTop: `max(${theme.spacing(1)}, env(safe-area-inset-top))`,
  },
  title: { flexGrow: 1 },
  close: { color: '#fff' },
  body: {
    flex: '1 1 auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing(0, 2),
    minHeight: 0,
  },
  frame: {
    position: 'relative',
    height: 'min(64vh, 640px)',
    maxWidth: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    outline: '2px solid rgba(255,255,255,0.9)',
    [theme.breakpoints.down('sm')]: { height: '100%', maxHeight: '70dvh' },
  },
  grid: {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    backgroundImage:
      'linear-gradient(to right, transparent calc(33.33% - 0.5px), rgba(255,255,255,0.45) calc(33.33% - 0.5px), rgba(255,255,255,0.45) calc(33.33% + 0.5px), transparent calc(33.33% + 0.5px), transparent calc(66.66% - 0.5px), rgba(255,255,255,0.45) calc(66.66% - 0.5px), rgba(255,255,255,0.45) calc(66.66% + 0.5px), transparent calc(66.66% + 0.5px)), linear-gradient(to bottom, transparent calc(33.33% - 0.5px), rgba(255,255,255,0.45) calc(33.33% - 0.5px), rgba(255,255,255,0.45) calc(33.33% + 0.5px), transparent calc(33.33% + 0.5px), transparent calc(66.66% - 0.5px), rgba(255,255,255,0.45) calc(66.66% - 0.5px), rgba(255,255,255,0.45) calc(66.66% + 0.5px), transparent calc(66.66% + 0.5px))',
  },
  footer: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1),
    padding: theme.spacing(1.5, 2),
    paddingBottom: `max(${theme.spacing(1.5)}, env(safe-area-inset-bottom))`,
    [theme.breakpoints.up('sm')]: { flexDirection: 'row-reverse', alignItems: 'center' },
  },
  hint: { color: 'rgba(255,255,255,0.75)', flexGrow: 1 },
  cancel: { color: '#fff', borderColor: 'rgba(255,255,255,0.5)' },
}));

interface CropDialogProps {
  open: boolean;
  photo: CapturedPhoto;
  onClose: () => void;
  onCrop: (photo: CapturedPhoto) => void;
}

export function CropDialog({ open, photo, onClose, onCrop }: CropDialogProps) {
  const { classes } = useStyles();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [view, setView] = useState<{ zoom: ZoomState; size: Size }>({
    zoom: INITIAL_ZOOM,
    size: { width: 1, height: 1 },
  });
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);

  const image = { width: photo.canvas.width, height: photo.canvas.height };
  const region = visibleRegion(view.zoom, view.size, image);
  const tooSmall = Math.min(region.width, region.height) < MIN_CROP_SIDE;

  const handleZoomChange = useCallback((zoom: ZoomState, size: Size) => {
    setView({ zoom, size });
  }, []);

  const apply = async () => {
    setWorking(true);
    setFailed(false);
    try {
      onCrop(await cropPhoto(photo.canvas, region));
      onClose();
    } catch {
      setFailed(true);
    } finally {
      setWorking(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="md"
      PaperProps={{ className: classes.paper }}
      aria-labelledby="crop-dialog-title"
    >
      <div className={classes.header}>
        <Typography id="crop-dialog-title" variant="h3" component="h2" className={classes.title}>
          Crop your photo
        </Typography>
        <IconButton aria-label="Close" onClick={onClose} className={classes.close}>
          <CloseIcon />
        </IconButton>
      </div>
      <div className={classes.body}>
        <div className={classes.frame} style={{ aspectRatio: `${image.width} / ${image.height}` }}>
          <ZoomableImage
            src={photo.url}
            alt="Your photo, zoom in to crop"
            onZoomChange={handleZoomChange}
          />
          <div className={classes.grid} aria-hidden />
        </div>
      </div>
      <div className={classes.footer}>
        <Button
          variant="contained"
          size="large"
          startIcon={working ? <CircularProgress size={20} color="inherit" /> : <CropIcon />}
          onClick={() => void apply()}
          disabled={view.zoom.scale <= 1 || tooSmall || working}
        >
          Use this crop
        </Button>
        <Button variant="outlined" size="large" className={classes.cancel} onClick={onClose}>
          Cancel
        </Button>
        <Typography
          variant="body2"
          className={classes.hint}
          role={failed || tooSmall ? 'alert' : undefined}
        >
          {failed
            ? 'Cropping did not work. Please try again.'
            : tooSmall
              ? 'That is too close. Zoom out a little so your whole face fits.'
              : 'Pinch or scroll to zoom, drag to move. Everything inside the frame is kept.'}
        </Typography>
      </div>
    </Dialog>
  );
}
