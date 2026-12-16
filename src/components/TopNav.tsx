'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Compass,
  Globe,
  Lock,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ActiveTab, TrialState } from '@/lib/types';

interface TopNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  trialState: TrialState;
  isMuted: boolean;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  onToggleTrialState: () => void;
  onSimulateStrangerPatch: () => void;
  onToggleMute: () => void;
  onResetDemo: () => void;
}

const TABS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'canvas', label: 'Canvas · Live' },
  { id: 'diary', label: 'Visual Diary' },
];

export function TopNav({
  activeTab,
  onSelectTab,
  trialState,
  isMuted,
  demoMode,
  onToggleDemoMode,
  onToggleTrialState,
  onSimulateStrangerPatch,
  onToggleMute,
  onResetDemo,
}: TopNavProps) {
  const [demoOpen, setDemoOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!demoOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setDemoOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [demoOpen]);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 pointer-events-none px-3.5 pt-3.5 md:px-7 md:pt-5">
      <div className="relative flex items-center justify-between md:justify-center gap-2 max-w-[1600px] mx-auto">
        {/* Center floating frosted dark liquid-glass pill — 2 TABS ONLY (Figure 1 & Figure 3) */}
        <nav
          aria-label="Primary Navigation"
          className="pointer-events-auto inline-flex items-center gap-1 p-1 md:p-1.5 rounded-full bg-[#141820]/66 backdrop-blur-2xl border border-white/15 shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`relative flex items-center gap-2 px-3.5 py-1.5 md:px-5 md:py-2 rounded-full text-[12px] md:text-[14px] font-medium whitespace-nowrap transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'text-white bg-white/14 border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
                    : 'text-white/70 hover:text-white border border-transparent'
                }`}
              >
                {isActive && (
                  <span className="w-2 h-2 rounded-full bg-[#F5A64B] shadow-[0_0_10px_#F5A64B] shrink-0" />
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Top-right discreet Demo pill + V2 Guided Demo Controls popover */}
        <div
          ref={popoverRef}
          className="pointer-events-auto relative md:absolute md:right-0 md:top-1/2 md:-translate-y-1/2 shrink-0"
        >
          <button
            id="demo-controls-trigger"
            type="button"
            onClick={() => setDemoOpen((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 md:px-4 md:py-2 rounded-full text-[12px] md:text-[13px] font-medium whitespace-nowrap backdrop-blur-2xl border transition-all cursor-pointer ${
              demoOpen || demoMode
                ? 'bg-[#141820]/84 border-[#F5A64B]/65 text-white shadow-[0_0_20px_rgba(245,166,75,0.26)]'
                : 'bg-[#141820]/58 border-white/15 text-white/85 hover:text-white hover:border-white/30'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                demoMode || trialState === 'vaulted' || demoOpen
                  ? 'bg-[#F5A64B] shadow-[0_0_8px_#F5A64B]'
                  : 'bg-white/55'
              }`}
            />
            <span>{demoMode ? 'Demo · Guided' : 'Demo'}</span>
          </button>

          <AnimatePresence>
            {demoOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.18 }}
                className="absolute right-0 mt-2.5 w-[296px] rounded-[22px] bg-[#141820]/94 backdrop-blur-2xl border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.68)] p-4 text-left"
              >
                <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#F5A64B]" />
                    <span className="text-[13px] font-semibold text-white tracking-tight">
                      Pitch Demo Controls
                    </span>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/8 text-white/60">
                    V2
                  </span>
                </div>

                <div className="space-y-2">
                  {/* Guided V2 3-Step Take -> Void -> Patch Walkthrough */}
                  <button
                    id="demo-toggle-guided"
                    type="button"
                    onClick={() => {
                      onToggleDemoMode();
                      onSelectTab('canvas');
                      setDemoOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      demoMode
                        ? 'bg-[#F5A64B]/16 border-[#F5A64B]/55'
                        : 'bg-white/6 hover:bg-white/12 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Compass className="w-4 h-4 text-[#F5A64B] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium text-white truncate">
                          {demoMode ? 'Exit Guided Demo' : 'Start Guided Demo'}
                        </div>
                        <div className="text-[11px] text-white/55 truncate">
                          Step-by-step Take → Void → Patch prompts
                        </div>
                      </div>
                    </div>
                  </button>

                  <button
                    id="demo-toggle-trial"
                    type="button"
                    onClick={() => {
                      onToggleTrialState();
                      onSelectTab('diary');
                      setDemoOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Lock className="w-4 h-4 text-[#F5A64B] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium text-white truncate">
                          Toggle Trial State
                        </div>
                        <div className="text-[11px] text-white/55 truncate">
                          {trialState === 'vaulted'
                            ? 'Currently: Day 8+ Safely Archived'
                            : trialState === 'unlocked'
                            ? 'Currently: Pro Unlocked'
                            : 'Currently: Day 3 of 7 Trial'}
                        </div>
                      </div>
                    </div>
                  </button>

                  <button
                    id="demo-simulate-patch"
                    type="button"
                    onClick={() => {
                      onSimulateStrangerPatch();
                      setDemoOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-left transition-colors cursor-pointer"
                  >
                    <Globe className="w-4 h-4 text-[#F5A64B] shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-medium text-white">
                        Simulate Global Stranger Patch
                      </div>
                      <div className="text-[11px] text-white/55">
                        Inject live city painting + sound shift
                      </div>
                    </div>
                  </button>

                  <button
                    id="demo-toggle-mute"
                    type="button"
                    onClick={onToggleMute}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-left transition-colors cursor-pointer"
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4 text-white/70 shrink-0" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-[#F5A64B] shrink-0" />
                    )}
                    <div>
                      <div className="text-[12.5px] font-medium text-white">
                        {isMuted ? 'Unmute Soundscape' : 'Mute Soundscape'}
                      </div>
                      <div className="text-[11px] text-white/55">
                        80 BPM Tone.js ambient engine
                      </div>
                    </div>
                  </button>

                  <button
                    id="demo-reset-state"
                    type="button"
                    onClick={() => {
                      onResetDemo();
                      setDemoOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/4 hover:bg-white/10 border border-white/8 text-left transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 text-white/65 shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-medium text-white/85">
                        Reset Demo State
                      </div>
                      <div className="text-[11px] text-white/45">
                        Restore seeded canvas &amp; 6 memories
                      </div>
                    </div>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
