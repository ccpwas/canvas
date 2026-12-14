'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Download, Share2, X } from 'lucide-react';
import { TornPaperCanvas } from './TornPaperCanvas';
import { renderKeepsakeBlob } from '@/lib/collageRenderer';
import { CanvasPatch } from '@/lib/types';

interface ExportKeepsakeModalProps {
  open: boolean;
  onClose: () => void;
  patches: CanvasPatch[];
  stageCount?: number;
  memorySeed?: number;
  cityTrail: string[];
  artistCredit: string;
  caption?: string;
}

export function ExportKeepsakeModal({
  open,
  onClose,
  patches,
  stageCount,
  memorySeed,
  cityTrail,
  artistCredit,
  caption,
}: ExportKeepsakeModalProps) {
  const [busyMode, setBusyMode] = useState<'wallpaper' | 'story' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const shortArtist = artistCredit.split('—')[0].trim();
  const trailText = `Evolved in ${cityTrail.slice(0, 3).join(' · ')}`;

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleSaveWallpaper = async () => {
    try {
      setBusyMode('wallpaper');
      setStatusMessage(null);
      const blob = await renderKeepsakeBlob({
        patches,
        stageCount,
        memorySeed,
        cityTrail,
        artistCredit,
        mode: 'wallpaper',
      });
      triggerDownload(blob, 'keepsake-wallpaper.png');
      setStatusMessage('Saved 1080×1920 wallpaper (keepsake-wallpaper.png)');
    } catch {
      setStatusMessage('Could not render wallpaper. Please try again.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleShareStory = async () => {
    try {
      setBusyMode('story');
      setStatusMessage(null);
      const blob = await renderKeepsakeBlob({
        patches,
        stageCount,
        memorySeed,
        cityTrail,
        artistCredit,
        caption,
        mode: 'story',
      });

      const file = new File([blob], 'keepsake-story-card.png', { type: 'image/png' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: 'Living Canvas Keepsake',
          text: caption ? `"${caption}" — ${trailText}` : trailText,
          files: [file],
        });
        setStatusMessage('Story card shared.');
      } else {
        triggerDownload(blob, 'keepsake-story-card.png');
        setStatusMessage('Saved 9:16 Story card (keepsake-story-card.png)');
      }
    } catch {
      setStatusMessage('Share cancelled or unavailable — try saving directly.');
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/72 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[390px] md:max-w-[780px] rounded-[30px] bg-[#16191E]/92 backdrop-blur-2xl border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.75)] p-5 md:p-8 text-white"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Export Keepsake modal"
              className="absolute top-4 right-4 md:top-6 md:right-6 w-9 h-9 rounded-full bg-white/8 hover:bg-white/15 border border-white/12 flex items-center justify-center text-white/75 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col md:flex-row items-center gap-6 md:gap-9">
              {/* 9:16 Phone Lockscreen Preview Card */}
              <div className="flex flex-col items-center shrink-0">
                <h2 className="md:hidden text-lg font-medium tracking-tight mb-4">
                  Export Keepsake
                </h2>
                <div className="relative w-[228px] sm:w-[252px] aspect-[9/16] rounded-[24px] overflow-hidden border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
                  <TornPaperCanvas
                    patches={patches}
                    stageCount={stageCount}
                    memorySeed={memorySeed}
                  />
                  {/* Delicate bottom watermark matching Mobile Ref C */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 pt-14 pb-4 px-3 bg-gradient-to-t from-[#0D1015]/85 via-[#0D1015]/45 to-transparent text-center">
                    <p className="text-[11px] font-medium text-white/90 tracking-wide">
                      {trailText}
                    </p>
                    <p className="text-[10px] text-white/70 mt-0.5">{shortArtist}</p>
                  </div>
                </div>
              </div>

              {/* Right Column Actions */}
              <div className="flex-1 w-full flex flex-col justify-center">
                <h2 className="hidden md:block text-2xl font-medium tracking-tight mb-2">
                  Export Keepsake
                </h2>
                <p className="hidden md:block text-sm text-white/60 leading-relaxed mb-6">
                  Save this living collage moment as a crisp 1080×1920 lockscreen
                  wallpaper or shareable Story card with city evolution and
                  independent artist attribution.
                </p>

                <div className="space-y-3 w-full">
                  <button
                    id="export-save-wallpaper"
                    type="button"
                    disabled={busyMode !== null}
                    onClick={handleSaveWallpaper}
                    className="w-full py-3.5 px-5 rounded-full bg-white/10 hover:bg-white/16 border border-white/20 text-white text-[14px] font-medium flex items-center justify-center gap-2.5 transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4 text-[#F2B463]" />
                    <span>
                      {busyMode === 'wallpaper'
                        ? 'Rendering 1080×1920 PNG…'
                        : 'Save 9:16 Wallpaper'}
                    </span>
                  </button>

                  <button
                    id="export-share-story"
                    type="button"
                    disabled={busyMode !== null}
                    onClick={handleShareStory}
                    className="w-full py-3.5 px-5 rounded-full bg-white/8 hover:bg-white/14 border border-white/16 text-white text-[14px] font-medium flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Share2 className="w-4 h-4 text-white/75" />
                    <span>
                      {busyMode === 'story' ? 'Preparing Story Card…' : 'Share Story Card'}
                    </span>
                  </button>
                </div>

                {statusMessage && (
                  <div className="mt-4 flex items-center gap-2 text-xs text-[#F2B463] bg-[#F2B463]/10 border border-[#F2B463]/25 rounded-xl px-3.5 py-2.5">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{statusMessage}</span>
                  </div>
                )}

                <div className="mt-5 pt-4 border-t border-white/10 text-[11.5px] text-white/45 flex items-center justify-between">
                  <span>1080 × 1920 PNG · Lossless</span>
                  <span>Free Keepsake</span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
