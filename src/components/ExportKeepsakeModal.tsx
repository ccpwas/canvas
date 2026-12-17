'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Download,
  Film,
  Image as ImageIcon,
  Share2,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { TornPaperCanvas } from './TornPaperCanvas';
import {
  ExportAspectRatio,
  renderAnimatedKeepsakeBlob,
  renderKeepsakeBlob,
} from '@/lib/collageRenderer';
import { audioEngine } from '@/lib/audioEngine';
import {
  ArtistPresetId,
  AtmosphereMode,
  getArtistPreset,
  SceneId,
  StemMix,
} from '@/lib/types';

interface ExportKeepsakeModalProps {
  open: boolean;
  onClose: () => void;
  sceneId: SceneId;
  atmosphere?: AtmosphereMode;
  defaultAnimated?: boolean;
  artistPresetId: ArtistPresetId;
  initialMix: StemMix;
  seed?: number;
  cityTrail: string[];
  artistCredit: string;
  caption?: string;
}

export function ExportKeepsakeModal({
  open,
  onClose,
  sceneId,
  atmosphere = 'natural',
  defaultAnimated = true,
  artistPresetId,
  initialMix,
  seed,
  cityTrail,
  artistCredit,
  caption,
}: ExportKeepsakeModalProps) {
  const [previewAnimated, setPreviewAnimated] = useState<boolean>(defaultAnimated);
  const [aspectRatio, setAspectRatio] = useState<ExportAspectRatio>('9:16');
  const [busyMode, setBusyMode] = useState<'static' | 'animated' | 'story' | null>(null);
  const [recordProgress, setRecordProgress] = useState<{ pct: number; sec: number }>({
    pct: 0,
    sec: 0,
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const activePreset = getArtistPreset(artistPresetId);

  useEffect(() => {
    if (open) {
      setPreviewAnimated(defaultAnimated);
      setStatusMessage(null);
      setRecordProgress({ pct: 0, sec: 0 });
    } else {
      abortRef.current?.abort();
      abortRef.current = null;
    }
  }, [open, defaultAnimated]);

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

  const handleSaveStatic = async () => {
    try {
      setBusyMode('static');
      setStatusMessage(null);
      const blob = await renderKeepsakeBlob({
        sceneId,
        atmosphere,
        aspectRatio,
        seed,
        cityTrail,
        artistCredit,
        mode: 'wallpaper',
      });
      const ratioTag = aspectRatio === '3:4' ? '3x4' : '9x16';
      const dims = aspectRatio === '3:4' ? '1080×1440' : '1080×1920';
      const filename = `canvas-static-${ratioTag}.png`;
      triggerDownload(blob, filename);
      setStatusMessage(`Saved static ${dims} PNG (${filename})`);
    } catch {
      setStatusMessage('Could not render static PNG. Please try again.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleSaveAnimated = async () => {
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      setBusyMode('animated');
      setRecordProgress({ pct: 0, sec: 0 });
      setStatusMessage('Preparing saved soundscape for 30s recording…');

      const audioStream = await audioEngine.prepareExportAudio(
        artistPresetId,
        initialMix
      );
      audioEngine.setMuted(false);
      setStatusMessage(null);

      const { blob, extension } = await renderAnimatedKeepsakeBlob({
        sceneId,
        atmosphere,
        aspectRatio,
        seed,
        cityTrail,
        artistCredit,
        caption,
        mode: 'wallpaper',
        durationMs: 30000,
        audioStream,
        signal: controller.signal,
        onProgress: (pct, sec) => setRecordProgress({ pct, sec }),
      });

      const ratioTag = aspectRatio === '3:4' ? '3x4' : '9x16';
      const filename = `canvas-animated-30s-${ratioTag}.${extension}`;
      triggerDownload(blob, filename);
      setStatusMessage(`Saved 30s animated video with sound (${filename})`);
    } catch (err) {
      if ((err as Error)?.message === 'Export cancelled') {
        setStatusMessage('Recording cancelled.');
      } else {
        setStatusMessage(
          'Animated video export requires MediaRecorder support in your browser.'
        );
      }
    } finally {
      abortRef.current = null;
      audioEngine.setMuted(true);
      setBusyMode(null);
      setRecordProgress({ pct: 0, sec: 0 });
    }
  };

  const handleShareStory = async () => {
    try {
      setBusyMode('story');
      setStatusMessage(null);
      const blob = await renderKeepsakeBlob({
        sceneId,
        atmosphere,
        aspectRatio,
        seed,
        cityTrail,
        artistCredit,
        caption,
        mode: 'story',
      });

      const file = new File([blob], 'canvas-story-card.png', { type: 'image/png' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: 'Living Canvas Export',
          text: caption ? `"${caption}" — ${trailText}` : trailText,
          files: [file],
        });
        setStatusMessage('Story card shared.');
      } else {
        triggerDownload(blob, 'canvas-story-card.png');
        setStatusMessage(`Saved ${aspectRatio} Story card (canvas-story-card.png)`);
      }
    } catch {
      setStatusMessage('Share cancelled or unavailable — try saving directly.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleCloseModal = () => {
    abortRef.current?.abort();
    if (busyMode === 'animated') {
      audioEngine.setMuted(true);
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/72 backdrop-blur-md"
          onClick={handleCloseModal}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[390px] md:max-w-[780px] rounded-[30px] bg-[#16191E]/95 backdrop-blur-2xl border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.75)] p-5 md:p-8 text-white max-h-[92vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="Close Export modal"
              className="absolute top-4 right-4 md:top-6 md:right-6 w-9 h-9 rounded-full bg-white/8 hover:bg-white/15 border border-white/12 flex items-center justify-center text-white/75 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col md:flex-row items-center gap-6 md:gap-9">
              {/* Left Column: Preview Controls + Live Canvas Frame */}
              <div className="flex flex-col items-center shrink-0">
                <h2 className="md:hidden text-lg font-medium tracking-tight mb-3">
                  Export
                </h2>

                {/* Preview Static / Animated + 9:16 / 3:4 Toggles */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="inline-flex items-center p-1 rounded-full bg-white/6 border border-white/12">
                    <button
                      id="export-preview-static"
                      type="button"
                      onClick={() => setPreviewAnimated(false)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                        !previewAnimated
                          ? 'bg-white/16 text-white'
                          : 'text-white/55 hover:text-white/85'
                      }`}
                    >
                      <ImageIcon className="w-3 h-3" />
                      <span>Static</span>
                    </button>
                    <button
                      id="export-preview-animated"
                      type="button"
                      onClick={() => setPreviewAnimated(true)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                        previewAnimated
                          ? 'bg-[#F5A64B]/25 text-[#FFE5BE]'
                          : 'text-white/55 hover:text-white/85'
                      }`}
                    >
                      <Sparkles className="w-3 h-3 text-[#F5A64B]" />
                      <span>Animated</span>
                    </button>
                  </div>

                  <div className="inline-flex items-center p-1 rounded-full bg-white/6 border border-white/12">
                    <button
                      id="export-ratio-9-16"
                      type="button"
                      disabled={busyMode !== null}
                      onClick={() => setAspectRatio('9:16')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                        aspectRatio === '9:16'
                          ? 'bg-white/16 text-white'
                          : 'text-white/55 hover:text-white/85'
                      }`}
                    >
                      9:16
                    </button>
                    <button
                      id="export-ratio-3-4"
                      type="button"
                      disabled={busyMode !== null}
                      onClick={() => setAspectRatio('3:4')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                        aspectRatio === '3:4'
                          ? 'bg-white/16 text-white'
                          : 'text-white/55 hover:text-white/85'
                      }`}
                    >
                      3:4
                    </button>
                  </div>
                </div>

                <div
                  className={`relative rounded-[24px] overflow-hidden border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.6)] transition-all duration-200 ${
                    aspectRatio === '3:4'
                      ? 'w-[244px] sm:w-[268px] aspect-[3/4]'
                      : 'w-[216px] sm:w-[238px] aspect-[9/16]'
                  }`}
                >
                  <TornPaperCanvas
                    mode="diary-card"
                    diarySceneId={sceneId}
                    diarySeed={seed ?? 417}
                    isAnimated={previewAnimated}
                    atmosphere={atmosphere}
                    enableParallax={previewAnimated}
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 pt-14 pb-4 px-3 bg-gradient-to-t from-[#0D1015]/88 via-[#0D1015]/48 to-transparent text-center">
                    <p className="text-[11px] font-medium text-white/90 tracking-wide">
                      {trailText}
                    </p>
                    <p className="text-[10px] text-white/70 mt-0.5">{shortArtist}</p>
                  </div>
                </div>
              </div>

              {/* Right Column: Clean Export Actions */}
              <div className="flex-1 w-full flex flex-col justify-center">
                <h2 className="hidden md:block text-2xl font-medium tracking-tight mb-2">
                  Export
                </h2>
                <p className="hidden md:block text-sm text-white/60 leading-relaxed mb-5">
                  Save your memory as a crisp {aspectRatio} static PNG or a 30-second
                  animated video with its saved soundscape mix ({activePreset.artistName}).
                </p>

                <div className="mb-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/10 text-[11.5px] text-white/70 w-fit">
                  <Volume2 className="w-3.5 h-3.5 text-[#F5A64B]" />
                  <span>
                    Saved Mix · {activePreset.artistName} — {activePreset.trackTitle}
                  </span>
                </div>

                <div className="space-y-3 w-full">
                  <button
                    id="export-save-static"
                    type="button"
                    disabled={busyMode !== null}
                    onClick={handleSaveStatic}
                    className="w-full py-3.5 px-5 rounded-full bg-white/10 hover:bg-white/16 border border-white/20 text-white text-[14px] font-medium flex items-center justify-center gap-2.5 transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4 text-[#F5A64B]" />
                    <span>
                      {busyMode === 'static'
                        ? `Rendering ${aspectRatio} PNG…`
                        : `Save Static PNG (${aspectRatio})`}
                    </span>
                  </button>

                  <button
                    id="export-save-animated"
                    type="button"
                    disabled={busyMode !== null}
                    onClick={handleSaveAnimated}
                    className="w-full py-3.5 px-5 rounded-full bg-[#F5A64B]/18 hover:bg-[#F5A64B]/26 border border-[#F5A64B]/55 text-[#FFE5BE] text-[14px] font-medium flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Film className="w-4 h-4 text-[#F5A64B]" />
                    <span>
                      {busyMode === 'animated'
                        ? `Recording 30s Video (${recordProgress.sec}s / 30s · ${recordProgress.pct}%)`
                        : `Save 30s Animated Video (${aspectRatio} · with Sound)`}
                    </span>
                  </button>

                  <button
                    id="export-share-story"
                    type="button"
                    disabled={busyMode !== null}
                    onClick={handleShareStory}
                    className="w-full py-3 px-5 rounded-full bg-white/6 hover:bg-white/12 border border-white/14 text-white/85 text-[13.5px] font-medium flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Share2 className="w-4 h-4 text-white/75" />
                    <span>
                      {busyMode === 'story' ? 'Preparing Story Card…' : 'Share Story Card'}
                    </span>
                  </button>
                </div>

                {statusMessage && (
                  <div className="mt-4 flex items-center gap-2 text-xs text-[#F5A64B] bg-[#F5A64B]/10 border border-[#F5A64B]/25 rounded-xl px-3.5 py-2.5">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{statusMessage}</span>
                  </div>
                )}

                <div className="mt-5 pt-4 border-t border-white/10 text-[11.5px] text-white/45 flex items-center justify-between">
                  <span>9:16 &amp; 3:4 · Static PNG &amp; 30s Audio Video</span>
                  <span>Free Export</span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
