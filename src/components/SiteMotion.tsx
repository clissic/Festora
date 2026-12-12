import { useLayoutEffect, useRef } from 'react';
import { startCursorGlow, watchContent } from '../lib/motion';

export function SiteMotion() {
  const glowRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => startCursorGlow(glowRef.current), []);
  useLayoutEffect(() => watchContent(), []);

  return <div ref={glowRef} className="cursor-glow" aria-hidden="true" />;
}
