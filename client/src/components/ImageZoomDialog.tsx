import CloseIcon from '@mui/icons-material/Close';
import { Dialog, IconButton, Typography, useMediaQuery, useTheme } from '@mui/material';
import { makeStyles } from 'tss-react/mui';
import { ZoomableImage } from './ZoomableImage';

const useStyles = makeStyles()((theme) => ({
  paper: { background: '#0b1220', color: '#fff', overflow: 'hidden' },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(1, 1, 1, 2),
    paddingTop: `max(${theme.spacing(1)}, env(safe-area-inset-top))`,
  },
  title: { flexGrow: 1, minWidth: 0 },
  close: { color: '#fff' },
  body: {
    position: 'relative',
    height: 'min(78vh, 900px)',
    [theme.breakpoints.down('sm')]: { height: 'auto', flex: '1 1 auto', minHeight: 0 },
  },
  frame: { position: 'absolute', inset: 0 },
  hint: {
    padding: theme.spacing(1, 2),
    paddingBottom: `max(${theme.spacing(1)}, env(safe-area-inset-bottom))`,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
  },
}));

interface ImageZoomDialogProps {
  open: boolean;
  onClose: () => void;
  src: string;
  alt: string;
  title: string;
}

export function ImageZoomDialog({ open, onClose, src, alt, title }: ImageZoomDialogProps) {
  const { classes } = useStyles();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="lg"
      PaperProps={{ className: classes.paper }}
      aria-labelledby="zoom-dialog-title"
    >
      <div className={classes.header}>
        <Typography
          id="zoom-dialog-title"
          variant="h3"
          component="h2"
          noWrap
          className={classes.title}
        >
          {title}
        </Typography>
        <IconButton aria-label="Close" onClick={onClose} className={classes.close}>
          <CloseIcon />
        </IconButton>
      </div>
      <div className={classes.body}>
        <div className={classes.frame}>
          <ZoomableImage src={src} alt={alt} />
        </div>
      </div>
      <Typography variant="body2" className={classes.hint}>
        Pinch or scroll to zoom · drag to move · double-tap to reset
      </Typography>
    </Dialog>
  );
}
