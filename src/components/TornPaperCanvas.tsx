'use client';

import React, { useEffect, useRef } from 'react';
import { renderTornPaperCollage } from '@/lib/collageRenderer';
import { audioEngine } from '@/lib/audioEngine';
import { CanvasPatch, TextureId } from '@/lib/types';

interface TornPaperCanvasProps {
  patches: CanvasPatch[];
  stageCount?: number;
  memorySeed?: number;
  previewTexture?: TextureId | null;
  isCutoutVoid?: boolean;
  dimAmount?: number;
  showSoundRings?: boolean;
  atmosphereX?: number;
  atmosphereY?: number;
  className?: string;
}

export function TornPaperCanvas({
  patches,
  stageCount,
  memorySeed,
  previewTexture = null,
  isCutoutVoid = false,
  dimAmount = 0,
  showSoundRings = false,
  atmosphereX = 0.65,
  atmosphereY = 0.52,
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

      const timeSec = (performance.now() - startTime) / 1000;
      const amp = showSoundRings ? audioEngine.getAverageAmplitude() : 0.3;

      renderTornPaperCollage(ctx, w, h, {
        patches,
        stageCount,
        memorySeed,
        previewTexture,
        isCutoutVoid,
        dimAmount,
        showSoundRings,
        audioAmplitude: amp,
        atmosphereX,
        atmosphereY,
        timeSec,
      });
    };

    const observer = new ResizeObserver(() => {
      syncSizeAndDraw();
    });
    observer.observe(container);
    syncSizeAndDraw();

    if (showSoundRings) {
      const tick = () => {
        syncSizeAndDraw();
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [
    patches,
    stageCount,
    memorySeed,
    previewTexture,
    isCutoutVoid,
    dimAmount,
    showSoundRings,
    atmosphereX,
    atmosphereY,
  ]);

  return (
    <div ref={containerRef} className={`relative w-full h-full overflow-hidden ${className}`}>
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
