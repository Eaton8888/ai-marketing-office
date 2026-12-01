import { useEffect, useState } from 'react';
import type { QualityMode } from '../types';

export function prefersLowQuality(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (/Android|iPhone|iPod|Mobi/i.test(navigator.userAgent)) return true;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  return coarse && Math.min(window.innerWidth, window.innerHeight) < 900;
}

export function useLowQuality(mode: QualityMode): boolean {
  const [autoLow, setAutoLow] = useState(prefersLowQuality);
  useEffect(() => {
    const onResize = () => setAutoLow(prefersLowQuality());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  if (mode === 'low') return true;
  if (mode === 'high') return false;
  return autoLow;
}
