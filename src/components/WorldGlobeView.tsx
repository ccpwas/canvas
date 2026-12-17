'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Globe,
  Radio,
  Volume2,
} from 'lucide-react';
import {
  ArtistPresetId,
  assetPath,
  getArtistPreset,
  SCENE_META,
  WORLD_CANVAS_PINS,
  WorldCanvasPin,
} from '@/lib/types';
import { PeerPresence } from '@/lib/realtimeRoom';
import { audioEngine } from '@/lib/audioEngine';
import { earthSphereRenderer } from '@/lib/earthSphereRenderer';

interface WorldGlobeViewProps {
  peers: PeerPresence[];
  userCity: string;
  latestNote: string;
  onListenPreset: (presetId: ArtistPresetId) => void;
  onVisitCityCanvas: (pin: WorldCanvasPin) => void;
}

type GlobeFilter = 'all' | 'live' | 'recent';

// Subtle deterministic deep-space starfield for realistic orbital Earth backdrop
function generateStars(): Array<{ x: number; y: number; r: number; a: number }> {
  const stars: Array<{ x: number; y: number; r: number; a: number }> = [];
  let seed = 918273;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 110; i++) {
    stars.push({
      x: next(),
      y: next(),
      r: 0.6 + next() * 1.15,
      a: 0.14 + next() * 0.42,
    });
  }
  return stars;
}

const SPACE_STARS = generateStars();

function projectPoint(
  latDeg: number,
  lonDeg: number,
  rotLonRad: number,
  rotLatRad: number,
  radius: number,
  cx: number,
  cy: number
): { x: number; y: number; z: number; visible: boolean } {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180 - rotLonRad;

  const x0 = Math.cos(lat) * Math.sin(lon);
  const y0 = Math.sin(lat);
  const z0 = Math.cos(lat) * Math.cos(lon);

  // Tilt around X axis by rotLatRad
  const y1 = y0 * Math.cos(rotLatRad) - z0 * Math.sin(rotLatRad);
  const z1 = y0 * Math.sin(rotLatRad) + z0 * Math.cos(rotLatRad);

  return {
    x: cx + x0 * radius,
    y: cy - y1 * radius,
    z: z1,
    visible: z1 > -0.05,
  };
}

export function WorldGlobeView({
  peers,
  userCity,
  latestNote,
  onListenPreset,
  onVisitCityCanvas,
}: WorldGlobeViewProps) {
  const [filter, setFilter] = useState<GlobeFilter>('all');
  const [selectedPinId, setSelectedPinId] = useState<string>('world-hk');
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [desktopCardOpen, setDesktopCardOpen] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Rotation state (centered near East Asia / Hong Kong initially)
  const rotRef = useRef({
    lon: (114 * Math.PI) / 180,
    lat: (20 * Math.PI) / 180,
    targetLon: null as number | null,
    targetLat: null as number | null,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const projectedPinsRef = useRef<
    Array<{ pin: WorldCanvasPin; x: number; y: number; visible: boolean }>
  >([]);

  // Merge live room peers into the global pins list
  const pins = useMemo(() => {
    return WORLD_CANVAS_PINS.map((pin) => {
      const isUserCity =
        (userCity === 'HK' && pin.id === 'world-hk') ||
        pin.city.toLowerCase() === userCity.toLowerCase();
      if (isUserCity) {
        return {
          ...pin,
          status: 'live' as const,
          editedAgoLabel: 'Editing right now',
          activeEditors: Math.max(pin.activeEditors, peers.length),
          caption: latestNote || pin.caption,
        };
      }
      return pin;
    });
  }, [peers.length, userCity, latestNote]);

  const visiblePins = useMemo(() => {
    if (filter === 'live') return pins.filter((p) => p.status === 'live');
    if (filter === 'recent') return pins.filter((p) => p.status === 'recent');
    return pins;
  }, [pins, filter]);

  const selectedPin =
    visiblePins.find((p) => p.id === selectedPinId) ?? visiblePins[0] ?? pins[0];

  const focusPin = (pin: WorldCanvasPin, openSheet = true) => {
    setSelectedPinId(pin.id);
    if (openSheet) {
      setMobileSheetOpen(true);
      setDesktopCardOpen(true);
    }
    rotRef.current.targetLon = (pin.lon * Math.PI) / 180;
    rotRef.current.targetLat = (Math.max(-35, Math.min(48, pin.lat)) * Math.PI) / 180;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();

    const draw = (now: number) => {
      const t = now * 0.001;
      const rot = rotRef.current;

      if (!rot.dragging) {
        if (rot.targetLon !== null && rot.targetLat !== null) {
          // Shortest angular interpolation
          let dLon = rot.targetLon - rot.lon;
          while (dLon > Math.PI) dLon -= Math.PI * 2;
          while (dLon < -Math.PI) dLon += Math.PI * 2;
          rot.lon += dLon * 0.09;
          rot.lat += (rot.targetLat - rot.lat) * 0.09;
          if (Math.abs(dLon) < 0.005 && Math.abs(rot.targetLat - rot.lat) < 0.005) {
            rot.targetLon = null;
            rot.targetLat = null;
          }
        } else {
          rot.lon += 0.0014; // Serene slow earth rotation
        }
      }

      ctx.clearRect(0, 0, width, height);

      const isDesktop = width >= 768;
      const cx = isDesktop ? width * 0.37 : width * 0.5;
      const cy = isDesktop ? height * 0.52 : height * 0.49;
      const radius = isDesktop
        ? Math.min(width * 0.27, height * 0.36)
        : Math.min(width * 0.42, height * 0.29);

      // Subtle deep-space starfield backdrop
      for (const star of SPACE_STARS) {
        const twinkle = 0.72 + 0.28 * Math.sin(t * 0.9 + star.x * 19.0);
        ctx.fillStyle = `rgba(225, 236, 255, ${(star.a * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer Rayleigh blue atmospheric halo
      const halo = ctx.createRadialGradient(cx, cy, radius * 0.88, cx, cy, radius * 1.28);
      halo.addColorStop(0, 'rgba(72, 142, 240, 0.45)');
      halo.addColorStop(0.45, 'rgba(56, 118, 214, 0.16)');
      halo.addColorStop(1, 'rgba(12, 16, 24, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.28, 0, Math.PI * 2);
      ctx.fill();

      // Realistic NASA Blue Marble + drifting clouds 3D WebGL Earth sphere
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const earthCanvas = earthSphereRenderer.render({
        diameterPx: Math.round(radius * 2 * dpr),
        rotLonRad: rot.lon,
        rotLatRad: rot.lat,
        timeSec: t,
      });

      if (earthCanvas) {
        ctx.drawImage(earthCanvas, cx - radius, cy - radius, radius * 2, radius * 2);
      } else {
        const sphereGrad = ctx.createRadialGradient(
          cx - radius * 0.32,
          cy - radius * 0.32,
          radius * 0.12,
          cx,
          cy,
          radius
        );
        sphereGrad.addColorStop(0, '#224578');
        sphereGrad.addColorStop(0.55, '#142B4F');
        sphereGrad.addColorStop(1, '#091324');
        ctx.fillStyle = sphereGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Clip interior for luminous connecting arcs between active cities
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Luminous curved arcs connecting live cities
      const livePins = visiblePins.filter((p) => p.status === 'live');
      if (livePins.length >= 2) {
        for (let i = 0; i < livePins.length - 1; i++) {
          const a = projectPoint(livePins[i].lat, livePins[i].lon, rot.lon, rot.lat, radius, cx, cy);
          const b = projectPoint(
            livePins[i + 1].lat,
            livePins[i + 1].lon,
            rot.lon,
            rot.lat,
            radius,
            cx,
            cy
          );
          if (a.visible && b.visible) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2 - 26;
            ctx.quadraticCurveTo(mx, my, b.x, b.y);
            ctx.strokeStyle = 'rgba(245, 166, 75, 0.42)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }
      }

      ctx.restore();

      // Specular rim border on sphere
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Draw interactive city pins on top of sphere
      const nextProjected: Array<{
        pin: WorldCanvasPin;
        x: number;
        y: number;
        visible: boolean;
      }> = [];

      for (const pin of visiblePins) {
        const p = projectPoint(pin.lat, pin.lon, rot.lon, rot.lat, radius, cx, cy);
        nextProjected.push({ pin, x: p.x, y: p.y, visible: p.z > 0.04 });
        if (p.z <= 0.04) continue;

        const isSelected = selectedPin?.id === pin.id;
        const isLive = pin.status === 'live';
        const pulse = 1 + Math.sin(t * 3 + pin.lon) * 0.28;

        // Outer beacon ring
        ctx.beginPath();
        ctx.arc(p.x, p.y, (isSelected ? 14 : 9) * pulse, 0, Math.PI * 2);
        ctx.fillStyle = isLive
          ? 'rgba(52, 211, 153, 0.22)'
          : 'rgba(245, 166, 75, 0.2)';
        ctx.fill();

        // Core dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, isSelected ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = isLive ? '#34D399' : '#F5A64B';
        ctx.shadowColor = isLive ? '#34D399' : '#F5A64B';
        ctx.shadowBlur = isSelected ? 18 : 10;
        ctx.fill();
        ctx.shadowBlur = 0;

        if (isSelected) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
          ctx.strokeStyle = '#FAF6EE';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // City label
        ctx.font = isSelected
          ? '600 12px Inter, system-ui, sans-serif'
          : '500 11px Inter, system-ui, sans-serif';
        ctx.fillStyle = isSelected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.8)';
        ctx.textAlign = 'left';
        ctx.fillText(pin.city, p.x + 11, p.y + 4);
      }

      projectedPinsRef.current = nextProjected;
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [visiblePins, selectedPin]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check if user clicked a pin directly
    for (const item of projectedPinsRef.current) {
      if (!item.visible) continue;
      if (Math.hypot(item.x - x, item.y - y) <= 22) {
        focusPin(item.pin);
        return;
      }
    }

    rotRef.current.dragging = true;
    rotRef.current.targetLon = null;
    rotRef.current.targetLat = null;
    rotRef.current.lastX = e.clientX;
    rotRef.current.lastY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!rotRef.current.dragging) return;
    const dx = e.clientX - rotRef.current.lastX;
    const dy = e.clientY - rotRef.current.lastY;
    rotRef.current.lastX = e.clientX;
    rotRef.current.lastY = e.clientY;
    rotRef.current.lon -= dx * 0.007;
    rotRef.current.lat = Math.max(
      -1.1,
      Math.min(1.1, rotRef.current.lat + dy * 0.007)
    );
  };

  const handlePointerUp = () => {
    rotRef.current.dragging = false;
  };

  const selectedSceneMeta = selectedPin ? SCENE_META[selectedPin.sceneId] : null;
  const selectedArtist = selectedPin
    ? getArtistPreset(selectedPin.artistPresetId)
    : getArtistPreset('hana-tokyo');

  return (
    <section
      id="world-globe-view"
      className="relative w-full h-[100dvh] bg-[#11151C] text-white overflow-hidden select-none"
    >
      {/* Subtle studio ambient nebula glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/4 w-[520px] h-[520px] rounded-full bg-[#1C3666]/24 blur-[140px]" />
        <div className="absolute -bottom-24 right-1/4 w-[460px] h-[460px] rounded-full bg-[#DF8A2E]/12 blur-[140px]" />
      </div>

      {/* Interactive 3D Globe Canvas */}
      <div ref={containerRef} className="absolute inset-0">
        <canvas
          id="world-globe-canvas"
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block w-full h-full touch-none cursor-grab active:cursor-grabbing"
        />
      </div>

      {/* Top Filter Row (All 24h / Editing Live Now / Past 24 Hours) */}
      <div className="fixed top-[68px] md:top-[84px] left-4 right-4 md:left-7 md:right-auto z-20 flex flex-wrap items-center justify-center md:justify-start gap-2 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-full bg-[#141820]/76 backdrop-blur-2xl border border-white/15 shadow-lg">
          {(
            [
              { id: 'all', label: `All · 24h (${pins.length})` },
              {
                id: 'live',
                label: `Editing Now (${pins.filter((p) => p.status === 'live').length})`,
              },
              {
                id: 'recent',
                label: `Past 24h (${pins.filter((p) => p.status === 'recent').length})`,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              id={`globe-filter-${item.id}`}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3 py-1.5 rounded-full text-[11.5px] md:text-[12.5px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                filter === item.id
                  ? 'bg-white/15 text-white border border-white/20'
                  : 'text-white/65 hover:text-white border border-transparent'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom-Left Quick City Strip & Drag Hint (Desktop) */}
      <div className="hidden md:flex flex-col gap-2.5 fixed left-7 bottom-7 z-20 max-w-[54vw]">
        <div className="flex flex-wrap items-center gap-1.5">
          {visiblePins.map((pin) => {
            const active = selectedPin?.id === pin.id;
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => focusPin(pin)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium backdrop-blur-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#141820]/88 border-[#F5A64B]/70 text-white shadow-[0_0_16px_rgba(245,166,75,0.28)]'
                    : 'bg-[#141820]/55 border-white/12 text-white/70 hover:text-white'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    pin.status === 'live' ? 'bg-emerald-400' : 'bg-[#F5A64B]'
                  }`}
                />
                <span>{pin.city}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[12px] text-white/45 flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5" />
          <span>Drag globe to explore live &amp; past-24h canvases worldwide</span>
        </p>
      </div>

      {/* Selected Global Canvas Preview Card — Collapsible on Mobile (default collapsed peek pill) & Desktop */}
      {selectedPin && (
        <>
          {/* MOBILE: Collapsible Bottom Sheet */}
          <div className="md:hidden fixed left-4 right-4 bottom-4 z-20">
            {!mobileSheetOpen ? (
              <button
                id="world-card-expand-mobile"
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                className="w-full flex items-center justify-between gap-2.5 px-4 py-3 rounded-[22px] bg-[#141820]/86 backdrop-blur-2xl border border-white/16 shadow-[0_18px_50px_rgba(0,0,0,0.65)] text-left active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      selectedPin.status === 'live'
                        ? 'bg-emerald-400 animate-pulse'
                        : 'bg-[#F5A64B]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-white truncate">
                      {selectedPin.city}, {selectedPin.country}
                    </div>
                    <div className="text-[11px] text-white/55 truncate">
                      {selectedPin.editedAgoLabel} · Tap to view canvas
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] text-white/85 font-medium shrink-0">
                  <span>Open</span>
                  <ChevronUp className="w-3.5 h-3.5 text-[#F5A64B]" />
                </span>
              </button>
            ) : (
              <motion.aside
                key={`mobile-${selectedPin.id}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="rounded-[26px] bg-[#141820]/90 backdrop-blur-2xl border border-white/16 shadow-[0_24px_70px_rgba(0,0,0,0.72)] p-4 max-h-[72vh] overflow-y-auto"
              >
                {/* Collapse Handle + Header */}
                <button
                  id="world-card-collapse-mobile"
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  aria-label="Collapse city preview"
                  className="w-full flex items-center justify-between gap-2 mb-3 pb-2 border-b border-white/10"
                >
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                      selectedPin.status === 'live'
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                        : 'bg-[#F5A64B]/12 border-[#F5A64B]/35 text-[#FFE2B4]'
                    }`}
                  >
                    {selectedPin.status === 'live' ? (
                      <Radio className="w-3 h-3 animate-pulse" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    <span>{selectedPin.editedAgoLabel}</span>
                  </span>

                  <span className="inline-flex items-center gap-1 text-[11.5px] text-white/65">
                    <span>
                      {selectedPin.city}, {selectedPin.country}
                    </span>
                    <ChevronDown className="w-4 h-4 text-white/70" />
                  </span>
                </button>

                {/* Hand-Painted Canvas Preview */}
                <div className="relative w-full aspect-[16/10] rounded-[18px] overflow-hidden border border-white/14 mb-3 bg-[#1A202C]">
                  {selectedSceneMeta?.imagePath && (
                    <img
                      src={assetPath(selectedSceneMeta.imagePath)}
                      alt={selectedSceneMeta.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 pt-10 pb-2.5 px-3 bg-gradient-to-t from-[#0D1015]/88 via-[#0D1015]/45 to-transparent">
                    <div className="text-[11px] text-[#F5A64B] font-medium">
                      {selectedPin.moodLabel}
                    </div>
                  </div>
                </div>

                {/* Anonymous Serif Quote */}
                <p className="font-serif text-[16.5px] text-[#FAF6EE] leading-snug mb-2.5">
                  “{selectedPin.caption}”
                </p>

                <div className="text-[11px] text-white/55 mb-3.5">
                  {selectedArtist.credit} · {selectedArtist.trackTitle}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    id="world-listen-btn-mobile"
                    type="button"
                    onClick={async () => {
                      await audioEngine.ensureStarted();
                      onListenPreset(selectedPin.artistPresetId);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-full bg-white/10 hover:bg-white/18 border border-white/18 text-white text-[12.5px] font-medium transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#F5A64B]" />
                    <span>Listen</span>
                  </button>

                  <button
                    id="world-visit-canvas-btn-mobile"
                    type="button"
                    onClick={() => onVisitCityCanvas(selectedPin)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-full bg-white hover:bg-[#F5EFE4] text-neutral-950 text-[12.5px] font-semibold transition-colors"
                  >
                    <span>Open Canvas</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.aside>
            )}
          </div>

          {/* DESKTOP: Collapsible Floating Right Card */}
          <div className="hidden md:block fixed right-7 top-1/2 -translate-y-1/2 z-20">
            {!desktopCardOpen ? (
              <button
                id="world-card-expand-desktop"
                type="button"
                onClick={() => setDesktopCardOpen(true)}
                className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#141820]/84 hover:bg-[#141820]/94 backdrop-blur-2xl border border-white/16 shadow-[0_18px_50px_rgba(0,0,0,0.6)] text-white cursor-pointer"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    selectedPin.status === 'live'
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-[#F5A64B]'
                  }`}
                />
                <span className="text-[12.5px] font-medium">{selectedPin.city}</span>
                <ChevronUp className="w-3.5 h-3.5 text-[#F5A64B]" />
              </button>
            ) : (
              <motion.aside
                key={`desktop-${selectedPin.id}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="w-[360px] rounded-[26px] bg-[#141820]/84 backdrop-blur-2xl border border-white/16 shadow-[0_24px_70px_rgba(0,0,0,0.65)] p-5"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                      selectedPin.status === 'live'
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                        : 'bg-[#F5A64B]/12 border-[#F5A64B]/35 text-[#FFE2B4]'
                    }`}
                  >
                    {selectedPin.status === 'live' ? (
                      <Radio className="w-3 h-3 animate-pulse" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    <span>{selectedPin.editedAgoLabel}</span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11.5px] text-white/55">
                      {selectedPin.city}, {selectedPin.country}
                    </span>
                    <button
                      id="world-card-collapse-desktop"
                      type="button"
                      onClick={() => setDesktopCardOpen(false)}
                      aria-label="Collapse city card"
                      className="w-6 h-6 rounded-full bg-white/8 hover:bg-white/16 flex items-center justify-center text-white/65 hover:text-white cursor-pointer"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="relative w-full aspect-[16/10] rounded-[18px] overflow-hidden border border-white/14 mb-3.5 bg-[#1A202C]">
                  {selectedSceneMeta?.imagePath && (
                    <img
                      src={assetPath(selectedSceneMeta.imagePath)}
                      alt={selectedSceneMeta.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 pt-10 pb-2.5 px-3 bg-gradient-to-t from-[#0D1015]/88 via-[#0D1015]/45 to-transparent">
                    <div className="text-[11px] text-[#F5A64B] font-medium">
                      {selectedPin.moodLabel}
                    </div>
                  </div>
                </div>

                <p className="font-serif text-[18.5px] text-[#FAF6EE] leading-snug mb-3">
                  “{selectedPin.caption}”
                </p>

                <div className="text-[11.5px] text-white/55 mb-4">
                  {selectedArtist.credit} · {selectedArtist.trackTitle}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    id="world-listen-btn"
                    type="button"
                    onClick={async () => {
                      await audioEngine.ensureStarted();
                      onListenPreset(selectedPin.artistPresetId);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-full bg-white/10 hover:bg-white/18 border border-white/18 text-white text-[12.5px] font-medium transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#F5A64B]" />
                    <span>Listen</span>
                  </button>

                  <button
                    id="world-visit-canvas-btn"
                    type="button"
                    onClick={() => onVisitCityCanvas(selectedPin)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-full bg-white hover:bg-[#F5EFE4] text-neutral-950 text-[12.5px] font-semibold transition-colors cursor-pointer"
                  >
                    <span>Open Canvas</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.aside>
            )}
          </div>
        </>
      )}
    </section>
  );
}
