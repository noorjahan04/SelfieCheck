import RestartAltIcon from '@mui/icons-material/RestartAlt';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import { IconButton, Paper, Tooltip, Typography } from '@mui/material';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { makeStyles } from 'tss-react/mui';
import {
  INITIAL_ZOOM,
  ZOOM_LIMITS,
  distance,
  midpoint,
  panBy,
  zoomAt,
  type Point,
  type Size,
  type ZoomState,
} from '../lib/zoom';

const PAN_STEP = 40;

const useStyles = makeStyles()((theme) => ({
  root: {
    position: 'relative',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    background: '#0b1220',
    touchAction: 'none',
    userSelect: 'none',
    cursor: 'zoom-in',
    borderRadius: 'inherit',
    '&:focus-visible': { outline: `3px solid ${theme.palette.warning.main}`, outlineOffset: -3 },
  },
  zoomed: { cursor: 'grab' },
  dragging: { cursor: 'grabbing' },
  image: {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    display: 'block',
    pointerEvents: 'none',
    transformOrigin: 'center center',
    willChange: 'transform',
  },
  animated: { transition: 'transform 160ms ease-out' },
  controls: {
    position: 'absolute',
    right: theme.spacing(1.5),
    bottom: theme.spacing(1.5),
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.25),
    padding: theme.spacing(0.25, 0.5),
    borderRadius: 999,
    background: 'rgba(15, 23, 42, 0.78)',
    color: '#fff',
    backdropFilter: 'blur(6px)',
  },
  controlButton: { color: '#fff', '&.Mui-disabled': { color: 'rgba(255,255,255,0.35)' } },
  percent: { minWidth: 44, textAlign: 'center', fontVariantNumeric: 'tabular-nums' },
}));

interface ZoomableImageProps {
  src: string;
  alt: string;
  onLoad?: () => void;
  onError?: () => void;
  imageClassName?: string;
  onZoomChange?: (zoom: ZoomState, view: Size) => void;
}

export function ZoomableImage({
  src,
  alt,
  onLoad,
  onError,
  imageClassName,
  onZoomChange,
}: ZoomableImageProps) {
  const { classes, cx } = useStyles();
  const containerRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const pinchStart = useRef<{ distance: number; zoom: ZoomState } | null>(null);
  const [zoom, setZoom] = useState<ZoomState>(INITIAL_ZOOM);
  const [dragging, setDragging] = useState(false);

  useEffect(() => setZoom(INITIAL_ZOOM), [src]);

  const measure = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    return rect ?? new DOMRect(0, 0, 1, 1);
  }, []);

  useEffect(() => onZoomChange?.(zoom, measure()), [zoom, onZoomChange, measure]);

  const toFocus = useCallback(
    (clientX: number, clientY: number): Point => {
      const rect = measure();
      return { x: clientX - rect.left - rect.width / 2, y: clientY - rect.top - rect.height / 2 };
    },
    [measure],
  );

  const zoomTo = useCallback(
    (scale: number, focus: Point = { x: 0, y: 0 }) =>
      setZoom((current) => zoomAt(current, scale, focus, measure())),
    [measure],
  );

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0015);
      setZoom((current) =>
        zoomAt(current, current.scale * factor, toFocus(event.clientX, event.clientY), measure()),
      );
    };
    element.addEventListener('wheel', handleWheel, { passive: false });
    return () => element.removeEventListener('wheel', handleWheel);
  }, [measure, toFocus]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchStart.current = { distance: distance(a, b), zoom };
    }
    setDragging(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const next = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, next);

    if (pointers.current.size === 2 && pinchStart.current) {
      const [a, b] = [...pointers.current.values()];
      const start = pinchStart.current;
      const centre = midpoint(a, b);
      setZoom(
        zoomAt(
          start.zoom,
          start.zoom.scale * (distance(a, b) / start.distance),
          toFocus(centre.x, centre.y),
          measure(),
        ),
      );
      return;
    }
    setZoom((current) =>
      panBy(current, { x: next.x - previous.x, y: next.y - previous.y }, measure()),
    );
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (pointers.current.size === 0) setDragging(false);
  };

  const handleDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    zoomTo(
      zoom.scale > ZOOM_LIMITS.min ? ZOOM_LIMITS.min : ZOOM_LIMITS.doubleTap,
      toFocus(event.clientX, event.clientY),
    );
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const actions: Record<string, () => void> = {
      '+': () => zoomTo(zoom.scale + ZOOM_LIMITS.step),
      '=': () => zoomTo(zoom.scale + ZOOM_LIMITS.step),
      '-': () => zoomTo(zoom.scale - ZOOM_LIMITS.step),
      '0': () => setZoom(INITIAL_ZOOM),
      ArrowLeft: () => setZoom((current) => panBy(current, { x: PAN_STEP, y: 0 }, measure())),
      ArrowRight: () => setZoom((current) => panBy(current, { x: -PAN_STEP, y: 0 }, measure())),
      ArrowUp: () => setZoom((current) => panBy(current, { x: 0, y: PAN_STEP }, measure())),
      ArrowDown: () => setZoom((current) => panBy(current, { x: 0, y: -PAN_STEP }, measure())),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  };

  const isZoomed = zoom.scale > ZOOM_LIMITS.min;

  return (
    <div
      ref={containerRef}
      className={cx(
        classes.root,
        isZoomed && classes.zoomed,
        dragging && isZoomed && classes.dragging,
      )}
      tabIndex={0}
      role="group"
      aria-roledescription="zoomable image"
      aria-label={`${alt}. Use plus and minus to zoom, arrow keys to move, 0 to reset.`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        onLoad={onLoad}
        onError={onError}
        className={cx(classes.image, !dragging && classes.animated, imageClassName)}
        style={{
          transform: `translate(${zoom.offset.x}px, ${zoom.offset.y}px) scale(${zoom.scale})`,
        }}
      />
      <Paper
        className={classes.controls}
        elevation={0}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
      >
        <Tooltip title="Zoom out">
          <span>
            <IconButton
              size="small"
              className={classes.controlButton}
              aria-label="Zoom out"
              disabled={!isZoomed}
              onClick={() => zoomTo(zoom.scale - ZOOM_LIMITS.step)}
            >
              <ZoomOutIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Typography variant="caption" className={classes.percent} aria-live="polite">
          {Math.round(zoom.scale * 100)}%
        </Typography>
        <Tooltip title="Zoom in">
          <span>
            <IconButton
              size="small"
              className={classes.controlButton}
              aria-label="Zoom in"
              disabled={zoom.scale >= ZOOM_LIMITS.max}
              onClick={() => zoomTo(zoom.scale + ZOOM_LIMITS.step)}
            >
              <ZoomInIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Reset">
          <span>
            <IconButton
              size="small"
              className={classes.controlButton}
              aria-label="Reset zoom"
              disabled={!isZoomed}
              onClick={() => setZoom(INITIAL_ZOOM)}
            >
              <RestartAltIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Paper>
    </div>
  );
}
