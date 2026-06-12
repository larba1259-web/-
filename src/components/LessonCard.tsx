/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, VolumeX, Play, Pause, RefreshCw, Layers } from 'lucide-react';
import { getGugudanRhythmText, speakGugudan, stopSpeaking } from '../utils';
import VisualHelper from './VisualHelper';

// Define theme presets for each Dan
export const DAN_THEMES: Record<number, { bg: string; text: string; border: string; accent: string; lightBg: string }> = {
  2: { bg: 'bg-indigo-500', text: 'text-indigo-800', border: 'border-indigo-200', accent: 'bg-indigo-100', lightBg: 'bg-indigo-50/50' },
  3: { bg: 'bg-emerald-500', text: 'text-emerald-800', border: 'border-emerald-200', accent: 'bg-emerald-100', lightBg: 'bg-emerald-50/50' },
  4: { bg: 'bg-violet-500', text: 'text-violet-800', border: 'border-violet-200', accent: 'bg-violet-100', lightBg: 'bg-violet-50/50' },
  5: { bg: 'bg-rose-500', text: 'text-rose-800', border: 'border-rose-200', accent: 'bg-rose-100', lightBg: 'bg-rose-50/50' },
  6: { bg: 'bg-amber-500', text: 'text-amber-800', border: 'border-amber-200', accent: 'bg-amber-100', lightBg: 'bg-amber-50/50' },
  7: { bg: 'bg-teal-500', text: 'text-teal-800', border: 'border-teal-200', accent: 'bg-teal-100', lightBg: 'bg-teal-50/50' },
  8: { bg: 'bg-pink-500', text: 'text-pink-800', border: 'border-pink-200', accent: 'bg-pink-100', lightBg: 'bg-pink-50/50' },
  9: { bg: 'bg-sky-500', text: 'text-sky-800', border: 'border-sky-200', accent: 'bg-sky-100', lightBg: 'bg-sky-50/50' },
};

export default function LessonCard() {
  const [selectedDan, setSelectedDan] = useState<number>(2);
  const [selectedMultiplier, setSelectedMultiplier] = useState<number>(3);
  
  // Relay reading states
  const [isRelayPlaying, setIsRelayPlaying] = useState<boolean>(false);
  const [activeRelayMult, setActiveRelayMult] = useState<number | null>(null);
  
  const relayTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Stop TTS if changing dan or unmounting
  useEffect(() => {
    return () => {
      stopRelay();
    };
  }, []);

  const stopRelay = () => {
    setIsRelayPlaying(false);
    setActiveRelayMult(null);
    stopSpeaking();
    if (relayTimeoutRef.current) {
      clearTimeout(relayTimeoutRef.current);
      relayTimeoutRef.current = null;
    }
  };

  const startRelay = () => {
    stopRelay();
    setIsRelayPlaying(true);
    playRelayStep(selectedDan, 1);
  };

  const playRelayStep = (dan: number, step: number) => {
    if (step > 9) {
      stopRelay();
      return;
    }
    
    setActiveRelayMult(step);
    setSelectedMultiplier(step);
    
    const textToSpeak = getGugudanRhythmText(dan, step);
    
    speakGugudan(
      textToSpeak,
      () => {},
      () => {
        // Wait 800ms, then go to the next step if relay is still active
        relayTimeoutRef.current = setTimeout(() => {
          playRelayStep(dan, step + 1);
        }, 900);
      }
    );
  };

  // Play a single formula sound
  const playSingleFormula = (dan: number, mult: number) => {
    stopRelay();
    setSelectedMultiplier(mult);
    const soundText = getGugudanRhythmText(dan, mult);
    speakGugudan(soundText);
  };

  const currentTheme = DAN_THEMES[selectedDan] || DAN_THEMES[2];

  return (
    <div className="flex flex-col gap-6" id="gugudan-lesson-card">
      
      {/* 2Dan~9Dan selector */}
      <div className="flex flex-col gap-2">
        <label className="text-[11px] font-mono font-black text-slate-500 tracking-wider uppercase block select-none">
          [SELECT_DAN] 단 단계를 선택하여 즉시 프로토콜 가동 👇
        </label>
        
        <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
          {Array.from({ length: 8 }, (_, idx) => {
            const currentDan = idx + 2;
            const theme = DAN_THEMES[currentDan];
            const isSelected = selectedDan === currentDan;
            return (
              <button
                key={currentDan}
                onClick={() => {
                  stopRelay();
                  setSelectedDan(currentDan);
                  setSelectedMultiplier(1);
                }}
                className={`flex flex-col items-center justify-center p-3 border-2 border-[#141414] font-mono font-bold transition-all relative ${
                  isSelected
                    ? 'bg-[#141414] text-white'
                    : 'bg-[#E4E3E0] text-[#141414] hover:bg-white active:translate-y-0.5'
                }`}
                id={`btn-dan-select-${currentDan}`}
              >
                <span className="text-2xl font-black">{currentDan}</span>
                <span className="text-[10px] uppercase font-bold tracking-tighter block">DAN</span>
                {isSelected && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Study Arena Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 9 Multiplication Cards */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white p-4 md:p-6 border-2 border-[#141414]">
            
            {/* Header Row to fit high density theme */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#141414] pb-4 mb-4 select-none">
              <div className="flex items-center gap-2.5">
                <div className="p-2 border-2 border-[#141414] bg-[#141414] text-white">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[#141414] text-base font-black tracking-tight uppercase font-mono">
                    {selectedDan}단 완독 학습기 [LRN-{selectedDan}D]
                  </h3>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">
                    카드를 마우스/치 터치로 격발하면 오디오가 자동 구제됩니다.
                  </p>
                </div>
              </div>

              {/* Relay player */}
              {isRelayPlaying ? (
                <button
                  onClick={stopRelay}
                  className="bg-red-600 hover:bg-red-700 text-white font-mono font-bold text-xs px-3.5 py-1.5 border-2 border-[#141414] flex items-center gap-1.5 transition-all self-start sm:self-center"
                  id="btn-relay-stop"
                >
                  <Pause className="w-4 h-4 fill-white" />
                  MUTE_PLAY
                </button>
              ) : (
                <button
                  onClick={startRelay}
                  className="bg-emerald-400 hover:bg-emerald-500 text-[#141414] font-mono font-bold text-xs px-3.5 py-1.5 border-2 border-[#141414] flex items-center gap-1.5 transition-all self-start sm:self-center active:translate-y-0.5"
                  id="btn-relay-start"
                >
                  <Play className="w-4 h-4 fill-[#141414]" />
                  AUTO_PLAY (TTS)
                </button>
              )}
            </div>

            {/* Formula grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {Array.from({ length: 9 }).map((_, idx) => {
                const currentMult = idx + 1;
                const isActive = activeRelayMult === currentMult;
                const isSelected = selectedMultiplier === currentMult;
                const phraseRhythm = getGugudanRhythmText(selectedDan, currentMult);

                return (
                  <div
                    key={currentMult}
                    onClick={() => playSingleFormula(selectedDan, currentMult)}
                    className={`cursor-pointer p-4 border-2 transition-all flex flex-col justify-between h-28 relative select-none ${
                      isActive
                        ? 'border-[#141414] bg-amber-200'
                        : isSelected
                        ? 'border-[#141414] bg-indigo-100 ring-2 ring-[#141414] ring-offset-1'
                        : 'border-[#141414] hover:bg-neutral-100 bg-white'
                    }`}
                    id={`formula-card-${selectedDan}x${currentMult}`}
                  >
                    <div className="flex justify-between items-start w-full">
                      <span className="text-[9px] font-mono font-black text-slate-700 bg-slate-100 px-1.5 py-0.5 border border-slate-300">
                        {selectedDan} × {currentMult}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          playSingleFormula(selectedDan, currentMult);
                        }}
                        className="text-slate-700 hover:text-black transition-colors"
                        title="크게 듣기"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 text-left">
                      <div className="text-lg font-black font-mono tracking-tight text-neutral-900 leading-none">
                        {selectedDan}×{currentMult}={selectedDan * currentMult}
                      </div>
                      <div className="text-[10px] font-bold text-slate-500 mt-1 truncate">
                        &ldquo;{phraseRhythm}&rdquo;
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Dynamic Visualization canvas */}
        <div className="lg:col-span-5 h-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${selectedDan}-${selectedMultiplier}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
            >
              <VisualHelper dan={selectedDan} multiplier={selectedMultiplier} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
