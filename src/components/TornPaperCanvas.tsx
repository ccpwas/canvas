'use client';

import React, { useEffect, useRef } from 'react';
import {
  renderDiaryArtworkCard,
  renderHybridCollage,
  subscribeSceneImages,
} from '@/lib/collageRenderer';
import { AtmosphereMode, CanvasPatch, SceneId } from '@/lib/types';

interface TornPaperCanvasProps {
  mode?: 'hybrid' | 'diary-card';
  patches?: CanvasPatch[];
  stageCount?: number;
  focalSceneOverride?: SceneId;
  previewScene?: SceneId | null;
  isCutoutVoid?: boolean;
  showCurledCorner?: boolean;
  animatePulse?: boolean;
  isAnimated?: boolean;
  atmosphere?: AtmosphereMode;
  enableParallax?: boolean;
  diarySceneId?: SceneId;
  diarySeed?: number;
  className?: string;
}

const MAX_TILT_X = 0.56; // ~32 deg clamp (from motion-logic-handover.md)
const MAX_TILT_Y = 0.64; // ~37 deg clamp

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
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
  isAnimated = true,
  atmosphere = 'natural',
  enableParallax = true,
  diarySceneId = 'hk-yuenlong-lrt',
  diarySeed = 417,
  className = '',
}: TornPaperCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef({ width: 0, height: 0 });

  // Persistent 2.5D tilt state with exponential spring damping
  const tiltRef = useRef({
    targetX: 0,
    targetY: 0,
    x: 0,
    y: 0,
    isDragging: false,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
    gyroZeroBeta: null as number | null,
    gyroZeroGamma: null as number | null,
  });

  // Jump-free accumulated time across renders
  const animTimeRef = useRef(0);

  // Drag-only 2.5D Parallax Tilt + Double-click recenter + Mobile Gyroscope
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !enableParallax || !isAnimated) {
      // Smoothly return to neutral flat static orientation when disabled
      tiltRef.current.targetX = 0;
      tiltRef.current.targetY = 0;
      tiltRef.current.x = 0;
      tiltRef.current.y = 0;
      tiltRef.current.isDragging = false;
      if (canvasRef.current) {
        canvasRef.current.style.transform = '';
      }
      return;
    }

    const onPointerDown = (e: PointerEvent) => {
      // Only start drag tilt on primary pointer button
      if (e.button !== 0) return;
      const t = tiltRef.current;
      t.isDragging = true;
      t.startX = e.clientX;
      t.startY = e.clientY;
      t.baseX = t.targetX;
      t.baseY = t.targetY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const t = tiltRef.current;
      if (!t.isDragging) return;
      const dx = (e.clientX - t.startX) / Math.min(window.innerWidth, 480);
      const dy = (e.clientY - t.startY) / Math.min(window.innerHeight, 480);
      t.targetY = clamp(t.baseY + dx * 1.45, -MAX_TILT_Y, MAX_TILT_Y);
      t.targetX = clamp(t.baseX + dy * 1.35, -MAX_TILT_X, MAX_TILT_X);
    };

    const onPointerUp = () => {
      tiltRef.current.isDragging = false;
    };

    const onDblClick = () => {
      tiltRef.current.targetX = 0;
      tiltRef.current.targetY = 0;
    };

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      const t = tiltRef.current;
      if (t.gyroZeroBeta === null) {
        t.gyroZeroBeta = e.beta;
        t.gyroZeroGamma = e.gamma;
      }
      t.targetX = clamp((e.beta - t.gyroZeroBeta) / 35, -1, 1) * 0.42;
      t.targetY = clamp((e.gamma - (t.gyroZeroGamma ?? 0)) / 35, -1, 1) * 0.46;
    };

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    el.addEventListener('dblclick', onDblClick);
    window.addEventListener('deviceorientation', onDeviceOrientation);

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('dblclick', onDblClick);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
    };
  }, [enableParallax, isAnimated]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastMs = performance.now();

    const drawFrame = (dt: number) => {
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

      if (isAnimated) {
        // Jump-free incremental time accumulation
        animTimeRef.current += dt;
      }
      const elapsed = animTimeRef.current;

      // Frame-rate-independent exponential spring damping (k = 10 from handover doc)
      const tilt = tiltRef.current;
      if (isAnimated && enableParallax) {
        const smooth = 1 - Math.exp(-10 * dt);
        const idleX = tilt.isDragging ? 0 : Math.sin(elapsed * 0.42) * 0.04;
        const idleY = tilt.isDragging ? 0 : Math.cos(elapsed * 0.34) * 0.055;
        tilt.x = tilt.x + (tilt.targetX + idleX - tilt.x) * smooth;
        tilt.y = tilt.y + (tilt.targetY + idleY - tilt.y) * smooth;

        // Subtle 2.5D perspective card tilt for diary-card mode (framed shadowbox feel)
        if (mode === 'diary-card') {
          const rotX = (-tilt.x * 7.5).toFixed(2);
          const rotY = (tilt.y * 8.5).toFixed(2);
          canvas.style.transform = `perspective(1100px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(1.02)`;
        } else {
          canvas.style.transform = '';
        }
      } else {
        tilt.x = 0;
        tilt.y = 0;
        canvas.style.transform = '';
      }

      if (mode === 'diary-card') {
        renderDiaryArtworkCard(ctx, w, h, diarySceneId, diarySeed, {
          atmosphere,
          isAnimated,
          timeSec: elapsed,
          tiltX: tilt.x,
          tiltY: tilt.y,
        });
      } else {
        renderHybridCollage(ctx, w, h, {
          patches,
          stageCount,
          focalSceneOverride,
          previewScene,
          isCutoutVoid,
          showCurledCorner,
          pulsePhase: animatePulse ? elapsed * 2.1 : 0,
          isAnimated,
          atmosphere,
          timeSec: elapsed,
          tiltX: tilt.x,
          tiltY: tilt.y,
        });
      }
    };

    const observer = new ResizeObserver(() => {
      drawFrame(0);
    });
    observer.observe(container);
    const unsubImages = subscribeSceneImages(() => {
      drawFrame(0);
    });

    drawFrame(0);

    const shouldLoop = isAnimated || (animatePulse && mode === 'hybrid');
    if (shouldLoop) {
      const tick = (now: number) => {
        const dt = Math.min((now - lastMs) / 1000, 0.05); // clamp spikes on tab switch
        lastMs = now;
        drawFrame(dt);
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
    isAnimated,
    atmosphere,
    enableParallax,
    diarySceneId,
    diarySeed,
  ]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full transition-transform duration-150 ease-out will-change-transform"
      />
    </div>
  );
}
