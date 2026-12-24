import { useEffect, useRef } from 'react';
import { SceneManager } from '../scenes/SceneManager';

interface StageCanvasProps {
  reducedMotion: boolean;
  onReady: (manager: SceneManager) => void;
}

export function StageCanvas({ reducedMotion, onReady }: StageCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<SceneManager | null>(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let active = true;
    const manager = new SceneManager();
    managerRef.current = manager;

    void manager.init(host).then((ok) => {
      if (ok && active) {
        manager.setReducedMotion(reducedMotion);
        onReadyRef.current(manager);
      }
    });

    return () => {
      active = false;
      manager.destroy();
      managerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    managerRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  return <div ref={hostRef} className="wrapup-stage" aria-hidden="true" />;
}
