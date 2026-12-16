'use client';

import React, { useEffect, useRef } from 'react';
import {
  renderDiaryArtworkCard,
  renderHybridCollage,
  subscribeSceneImages,
} from '@/lib/collageRenderer';
import { CanvasPatch, SceneId } from '@/lib/types';

interface TornPaperCanvasProps {
  mode?: 'hybrid' | 'diary-card';
  patches?: CanvasPatch[];
  stageCount?: number;
  focalSceneOverride?: SceneId;
  previewScene?: SceneId | null;
  isCutoutVoid?: boolean;
  showCurledCorner?: boolean;
  animatePulse?: boolean;
  diarySceneId?: SceneId;
  diarySeed?: number;
  className?: string;
}

export function TornPaperCanvas({
  mode = 'hybrid',
  patches = [],
  stageCount,
  focalSceneOverride,
  previewScene = null,
  isCutoutVoid = false,
  showCurledCorner = true,
  animatePulse = false,
  diarySceneId = 'window-sea',
  diarySeed = 417,
  className = '',
}: TornPaperCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef({ width: 0, height: 0 });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startTime = performance.now();

    const syncSizeAndDraw = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));

      if (sizeRef.current.width !== w || sizeRef.current.height !== h) {
        sizeRef.current = { width: w, height: h };
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      if (mode === 'diary-card') {
        renderDiaryArtworkCard(ctx, w, h, diarySceneId, diarySeed);
      } else {
        const elapsed = (performance.now() - startTime) / 1000;
        renderHybridCollage(ctx, w, h, {
          patches,
          stageCount,
          focalSceneOverride,
          previewScene,
          isCutoutVoid,
          showCurledCorner,
          pulsePhase: animatePulse ? elapsed * 2.4 : 0,
        });
      }
    };

    const observer = new ResizeObserver(() => {
      syncSizeAndDraw();
    });
    observer.observe(container);
    const unsubImages = subscribeSceneImages(() => {
      syncSizeAndDraw();
    });
    syncSizeAndDraw();

    if (animatePulse && mode === 'hybrid') {
      const tick = () => {
        syncSizeAndDraw();
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      observer.disconnect();
      unsubImages();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [
    mode,
    patches,
    stageCount,
    focalSceneOverride,
    previewScene,
    isCutoutVoid,
    showCurledCorner,
    animatePulse,
    diarySceneId,
    diarySeed,
  ]);

  return (
    <div ref={containerRef} className={`relative w-full h-full overflow-hidden ${className}`}>
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
