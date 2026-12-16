'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import QRCode from 'qrcode';
import {
  Check,
  ChevronDown,
  Compass,
  Copy,
  Globe,
  Lock,
  LogOut,
  QrCode,
  RotateCcw,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ActiveTab, CITY_PRESETS, TrialState } from '@/lib/types';
import { buildRoomShareUrl, PeerPresence, SyncStatus } from '@/lib/realtimeRoom';

interface TopNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  roomId: string;
  syncStatus: SyncStatus;
  peers: PeerPresence[];
  userCity: string;
  memoryCount: number;
  trialState: TrialState;
  isMuted: boolean;
  demoMode: boolean;
  onChangeUserCity: (city: string) => void;
  onJoinRoom: (roomCode: string) => void;
  onLeaveRoom: () => void;
  onToggleDemoMode: () => void;
  onToggleTrialState: () => void;
  onLoadSampleDiary: () => void;
  onSimulateStrangerPatch: () => void;
  onToggleMute: () => void;
  onResetFresh: () => void;
}

const TABS: Array<{ id: ActiveTab; label: string; mobileLabel: string }> = [
  { id: 'canvas', label: 'Canvas', mobileLabel: 'Canvas' },
  { id: 'world', label: 'World Canvas', mobileLabel: 'World' },
  { id: 'diary', label: 'Visual Diary', mobileLabel: 'Diary' },
];

export function TopNav({
  activeTab,
  onSelectTab,
  roomId,
  syncStatus,
  peers,
  userCity,
  memoryCount,
  trialState,
  isMuted,
  demoMode,
  onChangeUserCity,
  onJoinRoom,
  onLeaveRoom,
  onToggleDemoMode,
  onToggleTrialState,
  onLoadSampleDiary,
  onSimulateStrangerPatch,
  onToggleMute,
  onResetFresh,
}: TopNavProps) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [pitchToolsOpen, setPitchToolsOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [joinInput, setJoinInput] = useState('');
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!panelOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPanelOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [panelOpen]);

  useEffect(() => {
    if (!panelOpen || !roomId) return;
    const shareUrl = buildRoomShareUrl(roomId);
    if (!shareUrl) return;
    QRCode.toDataURL(shareUrl, {
      width: 180,
      margin: 1,
      color: { dark: '#14171B', light: '#FAF6EE' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [panelOpen, roomId]);

  const handleCopyLink = async () => {
    const shareUrl = buildRoomShareUrl(roomId);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinInput.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleaned.length >= 3) {
      onJoinRoom(cleaned);
      setJoinInput('');
    }
  };

  const onlineCount = Math.max(1, peers.length);
  const otherCities = Array.from(new Set(peers.map((p) => p.city)));

  return (
    <header className="fixed top-0 left-0 right-0 z-40 pointer-events-none px-3 pt-3.5 md:px-7 md:pt-5">
      <div className="relative flex items-center justify-between md:justify-center gap-1.5 max-w-[1600px] mx-auto">
        {/* Center floating frosted dark liquid-glass pill — 3 TABS: Canvas | World Canvas | Visual Diary */}
        <nav
          aria-label="Primary Navigation"
          className="pointer-events-auto inline-flex items-center gap-0.5 md:gap-1 p-1 md:p-1.5 rounded-full bg-[#141820]/68 backdrop-blur-2xl border border-white/15 shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`relative flex items-center gap-1.5 md:gap-2 px-2.5 py-1.5 md:px-5 md:py-2 rounded-full text-[11.5px] md:text-[14px] font-medium whitespace-nowrap transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'text-white bg-white/14 border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
                    : 'text-white/70 hover:text-white border border-transparent'
                }`}
              >
                {isActive && (
                  <span className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-[#F5A64B] shadow-[0_0_10px_#F5A64B] shrink-0" />
                )}
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.mobileLabel}</span>
                {tab.id === 'diary' && memoryCount > 0 && (
                  <span className="text-[10px] px-1.5 rounded-full bg-white/12 text-white/80 tabular-nums">
                    {memoryCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Top-right Controls: Direct Mute Button + Live Sync Pill */}
        <div
          ref={popoverRef}
          className="pointer-events-auto relative md:absolute md:right-0 md:top-1/2 md:-translate-y-1/2 flex items-center gap-1.5 md:gap-2 shrink-0"
        >
          {/* Direct 1-Click Mute / Unmute Button Straight on UI */}
          <button
            id="global-mute-btn"
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute Soundscape' : 'Mute Soundscape'}
            title={isMuted ? 'Unmute Soundscape' : 'Mute Soundscape'}
            className={`inline-flex items-center justify-center w-8 h-8 md:w-9 md:h-9 rounded-full backdrop-blur-2xl border transition-all cursor-pointer ${
              isMuted
                ? 'bg-[#141820]/76 border-white/20 text-white/55 hover:text-white'
                : 'bg-[#141820]/62 border-white/15 text-[#F5A64B] hover:border-[#F5A64B]/55'
            }`}
          >
            {isMuted ? (
              <VolumeX className="w-3.5 h-3.5 md:w-4 md:h-4" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 md:w-4 md:h-4" />
            )}
          </button>

          {/* Live Sync / QR Trigger */}
          <button
            id="live-sync-trigger"
            type="button"
            onClick={() => setPanelOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 md:gap-2 px-2.5 py-1.5 md:px-4 md:py-2 rounded-full text-[11px] md:text-[13px] font-medium whitespace-nowrap backdrop-blur-2xl border transition-all cursor-pointer ${
              panelOpen || onlineCount > 1
                ? 'bg-[#141820]/84 border-[#F5A64B]/60 text-white shadow-[0_0_20px_rgba(245,166,75,0.24)]'
                : 'bg-[#141820]/58 border-white/15 text-white/88 hover:text-white hover:border-white/30'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 md:w-2 md:h-2 rounded-full shrink-0 ${
                syncStatus === 'connected'
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                  : syncStatus === 'connecting'
                  ? 'bg-[#F5A64B] animate-pulse'
                  : 'bg-white/50'
              }`}
            />
            <span className="hidden sm:inline">
              {onlineCount > 1 ? `${onlineCount} Live · Sync` : 'Sync Device'}
            </span>
            <span className="sm:hidden">{onlineCount > 1 ? `${onlineCount} Live` : 'Sync'}</span>
          </button>

          <AnimatePresence>
            {panelOpen && (
              <motion.div
                id="live-sync-popover"
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.18 }}
                className="absolute right-0 top-full mt-2.5 w-[316px] max-h-[82vh] overflow-y-auto rounded-[24px] bg-[#141820]/96 backdrop-blur-2xl border border-white/15 shadow-[0_24px_65px_rgba(0,0,0,0.72)] p-4 text-left"
              >
                <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-[#F5A64B]" />
                    <span className="text-[13.5px] font-semibold text-white tracking-tight">
                      Live Canvas Room
                    </span>
                  </div>
                  <span
                    className={`text-[10.5px] px-2 py-0.5 rounded-full border ${
                      syncStatus === 'connected'
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                        : 'bg-white/8 border-white/12 text-white/60'
                    }`}
                  >
                    {syncStatus === 'connected' ? 'Cloud Live' : 'Local Sync'}
                  </span>
                </div>

                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 border border-white/10 mb-3 text-xs">
                  <div className="flex items-center gap-2 text-white/85">
                    <Users className="w-3.5 h-3.5 text-[#F5A64B]" />
                    <span>
                      {onlineCount === 1
                        ? '1 person here · Scan QR to join'
                        : `${onlineCount} people quietly here`}
                    </span>
                  </div>
                  <span className="text-[11px] text-white/55 truncate max-w-[90px]">
                    {otherCities.join(', ')}
                  </span>
                </div>

                {/* QR Code + Room Code + Leave Room */}
                <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/5 border border-white/10 mb-3">
                  <div className="w-[96px] h-[96px] rounded-xl overflow-hidden bg-[#FAF6EE] p-1.5 shrink-0 flex items-center justify-center">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt={`Join room ${roomId}`}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <QrCode className="w-8 h-8 text-neutral-800" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] text-white/55">Scan with phone camera</div>
                    <div className="text-[16px] font-semibold tracking-wider text-[#F5A64B] font-mono mt-0.5">
                      {roomId}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <button
                        id="copy-room-link-btn"
                        type="button"
                        onClick={handleCopyLink}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-[11px] font-medium text-white transition-colors cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-white/75" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <button
                        id="leave-room-btn"
                        type="button"
                        onClick={() => {
                          onLeaveRoom();
                        }}
                        title="Leave current room and start a brand-new isolated room"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/14 hover:bg-rose-500/24 border border-rose-400/35 text-[11px] font-medium text-rose-200 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3 h-3" />
                        <span>Leave Room</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* City Selector for this device (drives local patching presets!) */}
                <div className="mb-3">
                  <div className="text-[11px] text-white/55 mb-1.5">
                    Your current location (sets local painting presets)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CITY_PRESETS.map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => onChangeUserCity(city)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                          userCity === city
                            ? 'bg-[#F5A64B]/22 border border-[#F5A64B]/70 text-[#FFE2B4]'
                            : 'bg-white/6 border border-white/10 text-white/65 hover:text-white'
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleJoinSubmit} className="flex items-center gap-2 mb-3">
                  <input
                    type="text"
                    value={joinInput}
                    onChange={(e) => setJoinInput(e.target.value)}
                    placeholder="Join room code..."
                    maxLength={12}
                    className="flex-1 rounded-xl bg-white/6 border border-white/12 focus:border-[#F5A64B]/60 focus:outline-none px-3 py-1.5 text-xs text-white placeholder:text-white/40 uppercase font-mono"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-white/12 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                  >
                    Join
                  </button>
                </form>

                {/* Collapsible Pitch / Simulation Tools */}
                <div className="pt-2.5 border-t border-white/10">
                  <button
                    id="pitch-tools-accordion"
                    type="button"
                    onClick={() => setPitchToolsOpen((prev) => !prev)}
                    className="w-full flex items-center justify-between py-1 text-[11.5px] font-medium text-white/60 hover:text-white/90 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#F5A64B]" />
                      Pitch &amp; Simulation Tools
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        pitchToolsOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {pitchToolsOpen && (
                    <div className="mt-2 space-y-1.5">
                      <button
                        id="demo-simulate-patch"
                        type="button"
                        onClick={() => {
                          onSimulateStrangerPatch();
                          setPanelOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/8 text-left transition-colors cursor-pointer"
                      >
                        <Globe className="w-3.5 h-3.5 text-[#F5A64B] shrink-0" />
                        <span className="text-[12px] text-white/90">
                          Simulate Incoming Stranger Patch
                        </span>
                      </button>

                      <button
                        id="demo-toggle-guided"
                        type="button"
                        onClick={() => {
                          onToggleDemoMode();
                          onSelectTab('canvas');
                          setPanelOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/8 text-left transition-colors cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5 text-[#F5A64B] shrink-0" />
                        <span className="text-[12px] text-white/90">
                          {demoMode ? 'Disable Guided Prompts' : 'Enable Guided Prompts'}
                        </span>
                      </button>

                      <button
                        id="demo-load-sample-diary"
                        type="button"
                        onClick={() => {
                          onLoadSampleDiary();
                          onSelectTab('diary');
                          setPanelOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/8 text-left transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#F5A64B] shrink-0" />
                        <span className="text-[12px] text-white/90">
                          Load Sample 4-Memory Diary
                        </span>
                      </button>

                      <button
                        id="demo-toggle-trial"
                        type="button"
                        onClick={() => {
                          onToggleTrialState();
                          onSelectTab('diary');
                          setPanelOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/8 text-left transition-colors cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5 text-[#F5A64B] shrink-0" />
                        <span className="text-[12px] text-white/90">
                          {trialState === 'vaulted'
                            ? 'Return to Active Trial'
                            : 'Preview Day 8+ Archived Vault'}
                        </span>
                      </button>

                      <button
                        id="demo-reset-fresh"
                        type="button"
                        onClick={() => {
                          onResetFresh();
                          setPanelOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/4 hover:bg-white/10 border border-white/8 text-left transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-white/65 shrink-0" />
                        <span className="text-[12px] text-white/80">
                          Reset to Fresh Day 1 (Empty Diary)
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
