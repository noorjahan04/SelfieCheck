import { useCallback, useEffect, useRef, useState } from 'react';

export type CameraError = 'DENIED' | 'NOT_FOUND' | 'IN_USE' | 'UNSUPPORTED' | 'UNKNOWN';
export type CameraStatus = 'idle' | 'starting' | 'ready' | 'error';

const ERROR_BY_NAME: Record<string, CameraError> = {
  NotAllowedError: 'DENIED',
  SecurityError: 'DENIED',
  NotFoundError: 'NOT_FOUND',
  OverconstrainedError: 'NOT_FOUND',
  NotReadableError: 'IN_USE',
  AbortError: 'IN_USE',
};

export function cameraErrorFrom(error: unknown): CameraError {
  const name = error instanceof Error || error instanceof DOMException ? error.name : '';
  return ERROR_BY_NAME[name] ?? 'UNKNOWN';
}

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const attemptRef = useRef(0);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [error, setError] = useState<CameraError | null>(null);

  const stop = useCallback(() => {
    attemptRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(async () => {
    stop();
    const attempt = attemptRef.current;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error');
      setError('UNSUPPORTED');
      return;
    }
    setStatus('starting');
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      if (attempt !== attemptRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStatus('ready');
    } catch (cause) {
      if (attempt !== attemptRef.current) return;
      setStatus('error');
      setError(cameraErrorFrom(cause));
    }
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { videoRef, status, error, start, stop };
}
