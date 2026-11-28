import { Alert, AlertTitle, Button } from '@mui/material';
import type { CameraError } from '../camera/useCamera';

const HELP: Record<CameraError, { title: string; message: string }> = {
  DENIED: {
    title: 'Camera access is blocked',
    message:
      'Tap the camera or lock icon next to the web address, choose Allow for the camera, then tap Try again.',
  },
  NOT_FOUND: {
    title: "We can't find a camera",
    message: 'Open this link on a phone that has a front camera.',
  },
  IN_USE: {
    title: 'Your camera is busy',
    message: 'Close other apps that use the camera, then tap Try again.',
  },
  UNSUPPORTED: {
    title: "This browser can't use the camera",
    message: 'Open this link in Chrome or Safari.',
  },
  UNKNOWN: {
    title: "The camera didn't start",
    message: 'Tap Try again. If it keeps happening, close and reopen your browser.',
  },
};

export function CameraHelp({ error, onRetry }: { error: CameraError; onRetry: () => void }) {
  const { title, message } = HELP[error];
  return (
    <Alert
      severity="warning"
      action={
        error === 'UNSUPPORTED' || error === 'NOT_FOUND' ? undefined : (
          <Button color="inherit" onClick={onRetry}>
            Try again
          </Button>
        )
      }
    >
      <AlertTitle>{title}</AlertTitle>
      {message}
    </Alert>
  );
}
