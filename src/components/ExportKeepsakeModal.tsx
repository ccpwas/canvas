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
  User,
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
  SCENE_META,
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
  username: string;
  onChangeUsername: (name: string) => void;
  artistCredit: string;
  /** User's personal inputted/saved thought from Visual Diary (rendered on PNG & 30s video if present) */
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
  username,
  onChangeUsername,
  artistCredit,
  caption,
}: ExportKeepsakeModalProps) {
  const [previewAnimated, setPreviewAnimated] = useState<boolean>(defaultAnimated);
  const [aspectRatio, setAspectRatio] = useState<ExportAspectRatio>('9:16');
  const [busyMode, setBusyMode] = useState<'static' | 'animated' | null>(null);
  const [recordProgress, setRecordProgress] = useState<{ pct: number; sec: number }>({
    pct: 0,
    sec: 0,
  });
  const [readyVideoFile, setReadyVideoFile] = useState<File | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const activePreset = getArtistPreset(artistPresetId);
  const userText = caption?.trim() || '';
  const cleanHandle = username.trim();
  const displayHandle = cleanHandle
    ? cleanHandle.startsWith('@')
      ? cleanHandle
      : `@${cleanHandle}`
    : '';
  const imageLocation = SCENE_META[sceneId]?.location || '';

  useEffect(() => {
    if (open) {
      setPreviewAnimated(defaultAnimated);
      setStatusMessage(null);
      setReadyVideoFile(null);
      setRecordProgress({ pct: 0, sec: 0 });
    } else {
      abortRef.current?.abort();
      abortRef.current = null;
    }
  }, [open, defaultAnimated]);

  // Clear cached video if aspect ratio or username changes
  useEffect(() => {
    setReadyVideoFile(null);
  }, [aspectRatio, sceneId, atmosphere, cleanHandle]);

  const shortArtist = artistCredit.split('—')[0].trim();
  const metaLine = [imageLocation, shortArtist].filter(Boolean).join(' · ');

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

  /**
   * Attempts native OS Share Sheet (iOS Safari / Android Chrome / PWA — like Spotify -> Instagram Stories).
   * Returns: 'shared' | 'cancelled' | 'needs-gesture' | 'unsupported'
   */
  const tryNativeShareFile = async (
    file: File
  ): Promise<'shared' | 'cancelled' | 'needs-gesture' | 'unsupported'> => {
    if (
      typeof navigator === 'undefined' ||
      typeof navigator.share !== 'function' ||
      typeof navigator.canShare !== 'function'
    ) {
      return 'unsupported';
    }
    try {
      if (!navigator.canShare({ files: [file] })) {
        return 'unsupported';
      }
      const shareText = [
        userText ? `“${userText}”` : '',
        displayHandle ? `— ${displayHandle}` : '',
        imageLocation,
        'Canvas',
      ]
        .filter(Boolean)
        .join(' · ');
      await navigator.share({
        title: 'Canvas',
        text: shareText,
        files: [file],
      });
      return 'shared';
    } catch (err) {
      const name = (err as Error)?.name;
      if (name === 'AbortError') return 'cancelled';
      if (name === 'NotAllowedError') return 'needs-gesture';
      return 'unsupported';
    }
  };

  const handleShareStatic = async () => {
    try {
      setBusyMode('static');
      setStatusMessage(null);
      const blob = await renderKeepsakeBlob({
        sceneId,
        atmosphere,
        aspectRatio,
        seed,
        username: cleanHandle || undefined,
        artistCredit,
        caption: userText || undefined,
        mode: 'wallpaper',
      });
      const ratioTag = aspectRatio === '3:4' ? '3x4' : '9x16';
      const filename = `canvas-static-${ratioTag}.png`;
      const file = new File([blob], filename, { type: 'image/png' });

      const result = await tryNativeShareFile(file);
      if (result === 'shared') {
        setStatusMessage('Shared static image.');
      } else if (result === 'cancelled') {
        setStatusMessage('Share cancelled.');
      } else {
        triggerDownload(blob, filename);
        setStatusMessage(`Saved ${aspectRatio} PNG (${filename})`);
      }
    } catch {
      setStatusMessage('Could not prepare static image. Please try again.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleShareReadyVideo = async () => {
    if (!readyVideoFile) return;
    const result = await tryNativeShareFile(readyVideoFile);
    if (result === 'shared') {
      setStatusMessage('Shared 30s animated video with sound.');
    } else if (result === 'cancelled') {
      setStatusMessage('Share cancelled.');
    } else {
      triggerDownload(readyVideoFile, readyVideoFile.name);
      setStatusMessage(`Saved 30s animated video (${readyVideoFile.name})`);
    }
  };

  const handleRecordAndShareAnimated = async () => {
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      setBusyMode('animated');
      setReadyVideoFile(null);
      setRecordProgress({ pct: 0, sec: 0 });
      setStatusMessage('Preparing saved soundscape for 30s video…');

      const audioStream = await audioEngine.prepareExportAudio(
        artistPresetId,
        initialMix
      );
      audioEngine.setMuted(false);
      setStatusMessage(null);

      const { blob, extension, mimeType } = await renderAnimatedKeepsakeBlob({
        sceneId,
        atmosphere,
        aspectRatio,
        seed,
        username: cleanHandle || undefined,
        artistCredit,
        caption: userText || undefined,
        mode: 'wallpaper',
        durationMs: 30000,
        audioStream,
        signal: controller.signal,
        onProgress: (pct, sec) => setRecordProgress({ pct, sec }),
      });

      const ratioTag = aspectRatio === '3:4' ? '3x4' : '9x16';
      const filename = `canvas-30s-${ratioTag}.${extension}`;
      const videoFile = new File([blob], filename, {
        type: mimeType.split(';')[0] || 'video/webm',
      });
      setReadyVideoFile(videoFile);

      const result = await tryNativeShareFile(videoFile);
      if (result === 'shared') {
        setStatusMessage('Shared 30s animated video with sound.');
      } else if (result === 'needs-gesture') {
        setStatusMessage(
          '30s video ready — tap "Open Share Menu" below to share to Instagram or any app.'
        );
      } else if (result === 'cancelled') {
        setStatusMessage('Share cancelled — video is still ready below.');
      } else {
        triggerDownload(blob, filename);
        setStatusMessage(`Saved 30s animated video with sound (${filename})`);
      }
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
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 pt-16 pb-3.5 px-3.5 bg-gradient-to-t from-[#0D1015]/94 via-[#0D1015]/58 to-transparent text-center">
                    {userText && (
                      <p className="font-serif text-[12.5px] leading-snug text-[#FAF6EE] mb-2 line-clamp-3 drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
                        “{userText}”
                      </p>
                    )}
                    {displayHandle && (
                      <p className="text-[10.5px] font-semibold text-[#FFE5BE] tracking-wide">
                        {displayHandle}
                      </p>
                    )}
                    <p className="text-[9px] text-white/75 mt-0.5">{metaLine}</p>
                    <p className="text-[8.5px] font-semibold tracking-[0.28em] uppercase text-white/50 mt-1.5">
                      Canvas
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Username + Native Mobile Share & Export Actions */}
              <div className="flex-1 w-full flex flex-col justify-center">
                <h2 className="hidden md:block text-2xl font-medium tracking-tight mb-2">
                  Export
                </h2>
                <p className="hidden md:block text-sm text-white/60 leading-relaxed mb-4">
                  Share straight to Instagram Stories, Messages, or save as a {aspectRatio}{' '}
                  static PNG or 30-second animated video with its saved soundscape.
                </p>

                {/* Username Attribution Input */}
                <div className="mb-3.5">
                  <label
                    htmlFor="export-username-input"
                    className="block text-[11px] text-white/55 mb-1.5 pl-1"
                  >
                    Shared by (username shown on export)
                  </label>
                  <div className="relative flex items-center">
                    <User className="w-3.5 h-3.5 text-[#F5A64B] absolute left-3.5 pointer-events-none" />
                    <input
                      id="export-username-input"
                      type="text"
                      maxLength={28}
                      value={username}
                      onChange={(e) => onChangeUsername(e.target.value)}
                      placeholder="@yourname"
                      className="w-full rounded-full bg-white/[0.06] border border-white/14 focus:border-[#F5A64B]/65 focus:outline-none pl-9 pr-4 py-2 text-[13px] text-white placeholder:text-white/35 transition-colors"
                    />
                  </div>
                </div>

                <div className="mb-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/10 text-[11.5px] text-white/70 w-fit">
                  <Volume2 className="w-3.5 h-3.5 text-[#F5A64B]" />
                  <span>
                    Saved Mix · {activePreset.artistName} — {activePreset.trackTitle}
                  </span>
                </div>

                <div className="space-y-3 w-full">
                  <button
                    id="export-share-static"
                    type="button"
                    disabled={busyMode !== null}
                    onClick={handleShareStatic}
                    className="w-full py-3.5 px-5 rounded-full bg-white hover:bg-[#F5EFE4] text-neutral-950 text-[14px] font-semibold flex items-center justify-center gap-2.5 transition-all shadow-[0_10px_28px_rgba(0,0,0,0.35)] cursor-pointer disabled:opacity-60"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>
                      {busyMode === 'static'
                        ? `Preparing ${aspectRatio} Image…`
                        : `Share Static Image (${aspectRatio})`}
                    </span>
                  </button>

                  {readyVideoFile ? (
                    <div className="space-y-2">
                      <button
                        id="export-share-ready-video"
                        type="button"
                        onClick={handleShareReadyVideo}
                        className="w-full py-3.5 px-5 rounded-full bg-[#F5A64B] hover:bg-[#F8B666] text-neutral-950 text-[14px] font-semibold flex items-center justify-center gap-2.5 transition-all shadow-[0_0_26px_rgba(245,166,75,0.4)] cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" />
                        <span>Open Share Menu · 30s Video</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerDownload(readyVideoFile, readyVideoFile.name)}
                        className="w-full py-2 px-4 rounded-full bg-white/6 hover:bg-white/12 border border-white/14 text-white/75 text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save video file to device</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      id="export-share-animated"
                      type="button"
                      disabled={busyMode !== null}
                      onClick={handleRecordAndShareAnimated}
                      className="w-full py-3.5 px-5 rounded-full bg-[#F5A64B]/18 hover:bg-[#F5A64B]/26 border border-[#F5A64B]/55 text-[#FFE5BE] text-[14px] font-medium flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60"
                    >
                      <Film className="w-4 h-4 text-[#F5A64B]" />
                      <span>
                        {busyMode === 'animated'
                          ? `Recording 30s Video (${recordProgress.sec}s / 30s · ${recordProgress.pct}%)`
                          : `Share 30s Animated Video (${aspectRatio} · with Sound)`}
                      </span>
                    </button>
                  )}
                </div>

                {statusMessage && (
                  <div className="mt-4 flex items-center gap-2 text-xs text-[#F5A64B] bg-[#F5A64B]/10 border border-[#F5A64B]/25 rounded-xl px-3.5 py-2.5">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{statusMessage}</span>
                  </div>
                )}

                <div className="mt-5 pt-4 border-t border-white/10 text-[11.5px] text-white/45 flex items-center justify-between">
                  <span>Native Share Sheet · 9:16 &amp; 3:4</span>
                  <span>Canvas</span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
