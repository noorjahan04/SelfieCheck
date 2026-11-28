import { useEffect, useState, type RefObject } from 'react';
import { checkLiveFrame, type PhotoCheck } from './photo';

const INTERVAL_MS = 400;

export function useLiveCheck(
  videoRef: RefObject<HTMLVideoElement>,
  enabled: boolean,
): PhotoCheck | null {
  const [check, setCheck] = useState<PhotoCheck | null>(null);

  useEffect(() => {
    if (!enabled) {
      setCheck(null);
      return;
    }
    let cancelled = false;
    let timer = 0;
    const tick = async () => {
      const video = videoRef.current;
      if (video?.videoWidth) {
        try {
          const result = await checkLiveFrame(video);
          if (!cancelled) setCheck(result);
        } catch {
          if (!cancelled) setCheck(null);
        }
      }
      if (!cancelled) timer = window.setTimeout(() => void tick(), INTERVAL_MS);
    };
    void tick();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [enabled, videoRef]);

  return check;
}
