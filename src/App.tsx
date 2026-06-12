/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ActiveTab, WrongAnswer } from './types';
import { loadWrongRecords, loadMasteryData, loadHighscores, stopSpeaking } from './utils';

// Import components
import LessonCard from './components/LessonCard';
import QuizArena from './components/QuizArena';
import MasteryGrid from './components/MasteryGrid';
import ErrorNotes from './components/ErrorNotes';

import { BookOpen, Trophy, Award, BookMarked, HelpCircle, GraduationCap, VolumeX, Sparkles, Heart } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('learn');
  const [wrongsCount, setWrongsCount] = useState<number>(0);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  // Dynamic statistics for the header as specified in the theme
  const [masteryCount, setMasteryCount] = useState<number>(0);
  const [accuracyPercent, setAccuracyPercent] = useState<string>('0.00');
  const [maxStreakCount, setMaxStreakCount] = useState<number>(0);

  // Poll stats to keep notifications and dynamic header widgets updated in real time
  const updateStats = () => {
    const list = loadWrongRecords();
    setWrongsCount(list.length);

    // Compute Mastery count
    const cells = loadMasteryData();
    const mastered = cells.filter(c => {
      if (c.attemptCount === 0) return false;
      const percentage = Math.round((c.correctCount / c.attemptCount) * 100);
      return percentage >= 85; 
    }).length;
    setMasteryCount(mastered);

    // Compute Accuracy
    const totalCorrect = cells.reduce((sum, c) => sum + c.correctCount, 0);
    const totalAttempts = cells.reduce((sum, c) => sum + c.attemptCount, 0);
    const accuracy = totalAttempts > 0 ? ((totalCorrect / totalAttempts) * 100).toFixed(1) : '100.0';
    setAccuracyPercent(accuracy);

    // Get max streak from highscores
    const highscores = loadHighscores();
    const bestStreak = highscores.reduce((max, cur) => Math.max(max, cur.score), 0);
    setMaxStreakCount(bestStreak || 0);

    setRefreshKey(prev => prev + 1);
  };

  useEffect(() => {
    updateStats();
    // Stop synthesize sounds if switching pages
    return () => {
      stopSpeaking();
    };
  }, [activeTab]);

  const handleMuteAll = () => {
    stopSpeaking();
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans flex flex-col justify-between p-2 md:p-4" id="gugudan-app-root">
      
      {/* Neo-Brutalist Frame around entire page */}
      <div className="w-full max-w-5xl mx-auto flex-grow flex flex-col bg-[#E4E3E0] border-4 md:border-8 border-[#141414] neo-box-shadow">
        
        {/* Terminal Header */}
        <header className="border-b-4 border-[#141414] flex flex-col md:flex-row items-stretch justify-between bg-[#E4E3E0]">
          {/* Logo & Info */}
          <div className="p-6 md:p-8 flex flex-col justify-center border-b-2 md:border-b-0 md:border-r-4 border-[#141414] flex-grow">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="bg-[#141414] text-[#E4E3E0] px-2 py-0.5 text-[10px] font-mono tracking-widest uppercase font-bold">
                SYSTEM OPERATIONAL
              </span>
              <span className="text-[10px] uppercase tracking-widest font-mono opacity-60">
                // REV 2.4-SYS
              </span>
            </div>
            
            <h1 className="text-3xl font-black tracking-tighter uppercase italic font-sans select-none">
              GUGUMASTER // PORTAL 01
            </h1>
            <p className="text-[10px] font-mono uppercase tracking-widest opacity-70 mt-1">
              구구단 마스터 클래스 -- 종합 지능 연산 학습 프로토콜
            </p>
          </div>

          {/* Quick Stats Widget (Classic Design HTML Look) */}
          <div className="flex bg-neutral-200/50 md:bg-transparent divide-x-2 border-b-2 md:border-b-0 border-[#141414] md:divide-x-4 divide-[#141414] select-none text-center md:text-left">
            
            <div className="flex-1 md:w-32 p-4 md:p-6 flex flex-col justify-center">
              <span className="text-[9px] font-mono opacity-60 uppercase tracking-tight block">정답 점수률</span>
              <span className="text-xl md:text-2xl font-black font-mono text-emerald-600">{accuracyPercent}%</span>
            </div>

            <div className="flex-1 md:w-32 p-4 md:p-6 flex flex-col justify-center">
              <span className="text-[9px] font-mono opacity-60 uppercase tracking-tight block">마스터 지표</span>
              <span className="text-xl md:text-2xl font-black font-mono">{masteryCount}/64</span>
            </div>

            <div className="flex-1 md:w-32 p-4 md:p-6 flex flex-col justify-center">
              <span className="text-[9px] font-mono opacity-60 uppercase tracking-tight block">최고 활성 격파</span>
              <span className="text-xl md:text-2xl font-black font-mono text-indigo-600">{maxStreakCount}</span>
            </div>

          </div>
        </header>

        {/* Content Wrapper */}
        <div className="flex-1 flex flex-col p-4 md:p-8 gap-6 bg-white">
          
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#141414] pb-4">
            <div className="text-xs text-slate-500 font-bold select-none">
              구구단 원리 시각화, 음성 모드, 퀴즈 배틀과 정비 오답노트
            </div>
            {/* Quick Voice Stop */}
            <button
              onClick={handleMuteAll}
              className="flex items-center gap-1.5 bg-[#141414] text-white hover:bg-neutral-800 border-2 border-[#141414] px-4 py-2 text-xs font-mono uppercase font-black transition-all cursor-pointer active:translate-y-0.5"
              title="모든 음성 읽기 정지"
              id="btn-voice-mute"
            >
              <VolumeX className="w-4 h-4 text-red-400" />
              보이스 즉시 음소거 [MUTE]
            </button>
          </div>

          {/* Navigation Grid (Chunky high-density look) */}
          <nav className="grid grid-cols-2 md:grid-cols-4 gap-2 select-none" aria-label="메뉴 선택">
            {/* Tab 1: Learn */}
            <button
              onClick={() => setActiveTab('learn')}
              className={`flex items-center justify-center gap-2 p-3 font-mono uppercase font-black text-xs md:text-sm border-2 border-[#141414] transition-all cursor-pointer ${
                activeTab === 'learn'
                  ? 'bg-[#141414] text-white'
                  : 'bg-[#E4E3E0] text-[#141414] hover:bg-[#141414] hover:text-white'
              }`}
              id="tab-button-learn"
            >
              <BookOpen className="w-4 h-4" />
              시각 학습 [Lrn]
            </button>

            {/* Tab 2: Quiz */}
            <button
              onClick={() => setActiveTab('quiz')}
              className={`flex items-center justify-center gap-2 p-3 font-mono uppercase font-black text-xs md:text-sm border-2 border-[#141414] transition-all cursor-pointer ${
                activeTab === 'quiz'
                  ? 'bg-[#141414] text-white'
                  : 'bg-[#E4E3E0] text-[#141414] hover:bg-[#141414] hover:text-white'
              }`}
              id="tab-button-quiz"
            >
              <HelpCircle className="w-4 h-4" />
              레벨 퀴즈 [Qz]
            </button>

            {/* Tab 3: Mastery Matrix */}
            <button
              onClick={() => setActiveTab('mastery')}
              className={`flex items-center justify-center gap-2 p-3 font-mono uppercase font-black text-xs md:text-sm border-2 border-[#141414] transition-all cursor-pointer ${
                activeTab === 'mastery'
                  ? 'bg-[#141414] text-white'
                  : 'bg-[#E4E3E0] text-[#141414] hover:bg-[#141414] hover:text-white'
              }`}
              id="tab-button-mastery"
            >
              <Trophy className="w-4 h-4" />
              마스터 격자 [Mtx]
            </button>

            {/* Tab 4: Errors */}
            <button
              onClick={() => setActiveTab('errors')}
              className={`flex items-center justify-center gap-2 p-3 font-mono uppercase font-black text-xs md:text-sm border-2 border-[#141414] transition-all cursor-pointer relative ${
                activeTab === 'errors'
                  ? 'bg-[#141414] text-white'
                  : 'bg-[#E4E3E0] text-[#141414] hover:bg-[#141414] hover:text-white'
              }`}
              id="tab-button-errors"
            >
              <BookMarked className="w-4 h-4" />
              오답 복습 [Err]
              
              {/* Errors count badge */}
              {wrongsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-red-600 border-2 border-[#141414] text-white text-[9px] font-black w-5 h-5 flex items-center justify-center rounded-full animate-bounce">
                  {wrongsCount}
                </span>
              )}
            </button>
          </nav>

          {/* Primary Workspace Panel */}
          <div className="border-4 border-[#141414] p-4 md:p-6 lg:p-8 bg-neutral-50/40 relative min-h-[420px]" id="primary-workspace">
            {/* Visual corner decorations for high-density tech terminal feel */}
            <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[#141414]" />
            <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-[#141414]" />
            <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-[#141414]" />
            <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-[#141414]" />

            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeTab}-${refreshKey}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="h-full"
              >
                {activeTab === 'learn' && <LessonCard />}
                {activeTab === 'quiz' && <QuizArena onMasteryUpdate={updateStats} />}
                {activeTab === 'mastery' && <MasteryGrid onRefreshData={updateStats} />}
                {activeTab === 'errors' && <ErrorNotes onRefreshData={updateStats} />}
              </motion.div>
            </AnimatePresence>
          </div>

        </div>

        {/* Console stats bottom bar */}
        <footer className="border-t-4 border-[#141414] bg-[#E4E3E0] py-4 px-6 md:px-8 text-[10px] font-mono uppercase tracking-tight flex flex-col sm:flex-row gap-4 items-center justify-between select-none">
          <div className="flex flex-wrap gap-4 md:gap-8 justify-center sm:justify-start">
            <span className="font-bold">ID: STUD-SYS-24</span>
            <span className="opacity-60">NETWORK: LOCAL_SYNAPSE_GRID</span>
            <span className="bg-emerald-200 text-emerald-800 px-2 py-0.5 font-bold border border-emerald-400">
              OPTIMAL STATE
            </span>
          </div>
          <div className="text-xs font-bold font-sans italic opacity-60">
            Gugudan Educational Protocol // Terminal UI 
          </div>
        </footer>

      </div>

      <div className="text-center text-[10px] font-mono tracking-widest uppercase opacity-40 py-4 select-none">
        © GUGUDAN MASTER INTEL SYSTEM INC.
      </div>
    </div>
  );
}

// Inline fallback for mini heart icon
function ChevronHeart({ className }: { className?: string }) {
  return (
    <Heart className={className} />
  );
}
