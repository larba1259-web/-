/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MasteryCell } from '../types';
import { loadMasteryData, saveMasteryData, speakGugudan } from '../utils';
import { Sparkles, Trophy, RotateCcw, AlertCircle, Info, Star } from 'lucide-react';

interface MasteryGridProps {
  onRefreshData?: () => void;
}

export default function MasteryGrid({ onRefreshData }: MasteryGridProps) {
  const [cells, setCells] = useState<MasteryCell[]>(() => loadMasteryData());
  const [selectedCell, setSelectedCell] = useState<MasteryCell | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);

  const getCellStats = (cell: MasteryCell) => {
    if (cell.attemptCount === 0) return { label: '학습 전', color: 'bg-white text-slate-400 border-[#141414] opacity-50 hover:opacity-100', percentage: 0 };
    const percentage = Math.round((cell.correctCount / cell.attemptCount) * 100);
    
    // Gold Mastery: 100% and at least 3 attempts
    if (percentage === 100 && cell.attemptCount >= 3) {
      return { label: '골드 마스터', color: 'bg-amber-300 text-neutral-950 font-black border-[#141414]', percentage, isGold: true };
    }
    // High Mastery (Perfect)
    if (percentage >= 85) {
      return { label: '완벽함', color: 'bg-neutral-100 text-neutral-900 font-bold border-[#141414]', percentage };
    }
    // Medium Mastery
    if (percentage >= 60) {
      return { label: '연습 필요', color: 'bg-yellow-50 text-neutral-900 border-[#141414]', percentage };
    }
    // Critical Mastery
    return { label: '집중 복습', color: 'bg-rose-200 text-rose-950 font-semibold border-[#141414]', percentage };
  };

  const handleCellClick = (cell: MasteryCell) => {
    setSelectedCell(cell);
    speakGugudan(`${cell.dan} 곱하기 ${cell.multiplier}은 ${cell.dan * cell.multiplier} 입니다.`);
  };

  const handleResetData = () => {
    const defaultMastery: MasteryCell[] = [];
    for (let d = 2; d <= 9; d++) {
      for (let m = 1; m <= 9; m++) {
        defaultMastery.push({
          dan: d,
          multiplier: m,
          correctCount: 0,
          attemptCount: 0
        });
      }
    }
    saveMasteryData(defaultMastery);
    setCells(defaultMastery);
    setSelectedCell(null);
    setShowResetConfirm(false);
    if (onRefreshData) onRefreshData();
  };

  // Pre-calculate metrics
  const totalSlots = 64; // 8x8 (rows 2..9, cols 2..9)
  const attemptedCount = cells.filter(c => c.attemptCount > 0).length;
  // Gold blocks
  const goldCount = cells.filter(c => {
    if (c.attemptCount === 0) return false;
    const percentage = Math.round((c.correctCount / c.attemptCount) * 100);
    return percentage === 100 && c.attemptCount >= 3;
  }).length;

  const totalCorrect = cells.reduce((sum, c) => sum + c.correctCount, 0);
  const totalAttempts = cells.reduce((sum, c) => sum + c.attemptCount, 0);
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  return (
    <div className="flex flex-col gap-6" id="gugudan-mastery-grid-view">
      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Metric 1 */}
        <div className="bg-white border-2 border-[#141414] p-4 flex items-center gap-4">
          <div className="p-2.5 bg-[#141414] text-[#E4E3E0] border border-[#141414]">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-[#141414] font-mono font-black uppercase block">
              PROGRESS // 마스터 진척도
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-2xl font-black text-[#141414] font-mono">{attemptedCount}</span>
              <span className="text-[10px] text-slate-500 font-mono font-bold">/ 64 SLOTS</span>
            </div>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white border-2 border-[#141414] p-4 flex items-center gap-4">
          <div className="p-2.5 bg-amber-300 text-neutral-900 border border-[#141414]">
            <Star className="w-5 h-5 fill-neutral-900 stroke-transparent" />
          </div>
          <div>
            <span className="text-[10px] text-[#141414] font-mono font-black uppercase block">
              GOLD_MEDALS // 골드 매치 타일
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-2xl font-black text-amber-600 font-mono">{goldCount}</span>
              <span className="text-[10px] text-slate-500 font-mono font-bold">/ 64 SLOTS</span>
            </div>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white border-2 border-[#141414] p-4 flex items-center gap-4">
          <div className="p-2.5 bg-neutral-200 text-[#141414] border border-[#141414]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-[#141414] font-mono font-black uppercase block">
              ACCURACY // 누적 문제 정답률
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-2xl font-black text-[#141414] font-mono">{overallAccuracy}%</span>
              <span className="text-[9px] text-slate-500 font-mono font-bold">
                ({totalCorrect} / {totalAttempts})
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive 8x8 Grid Table */}
        <div className="lg:col-span-8 bg-white border-2 border-[#141414] p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b-2 border-[#141414] mb-4">
            <div>
              <h3 className="font-mono font-black text-neutral-900 text-sm uppercase">MASTERY MATRIX CHART [8x8]</h3>
              <p className="text-[11px] text-slate-500 font-bold">
                각 셀은 연산의 마스터 정도를 가리키며 100% 정답에 도달 시 골드 레벨 타일이 개방됩니다.
              </p>
            </div>
            
            <button
              onClick={() => setShowResetConfirm(true)}
              className="text-red-600 hover:bg-rose-50 border-2 border-[#141414] rounded-none text-[10px] font-mono font-black px-2.5 py-1 transition-all flex items-center gap-1 active:translate-y-0.5"
              title="학습 기록 초기화"
              id="btn-mastery-reset"
            >
              <RotateCcw className="w-3 h-3" />
              RESET
            </button>
          </div>

          {/* Table container with overflow-x scroll for safety on very narrow screens */}
          <div className="overflow-x-auto select-none">
            <div className="min-w-[480px]">
              {/* x-axis headers */}
              <div className="grid grid-cols-9 gap-1 mb-1 text-center">
                <div className="font-mono font-black text-xs text-neutral-700 flex items-center justify-center h-10 w-full bg-[#E4E3E0] border border-[#141414]">
                  ×
                </div>
                {Array.from({ length: 8 }, (_, idx) => idx + 2).map((col) => (
                  <div
                    key={col}
                    className="font-mono font-black text-xs text-neutral-900 h-10 flex items-center justify-center bg-[#E5E4E0]/40 border border-[#141414]"
                  >
                    {col}
                  </div>
                ))}
              </div>

              {/* Rows */}
              <div className="space-y-1">
                {Array.from({ length: 8 }, (_, rIdx) => rIdx + 2).map((row) => (
                  <div key={row} className="grid grid-cols-9 gap-1">
                    {/* Row header */}
                    <div className="font-mono font-black text-xs text-neutral-900 h-10 flex items-center justify-center bg-[#E5E4E0]/40 border border-[#141414]">
                      {row}단
                    </div>

                    {/* Cells */}
                    {Array.from({ length: 8 }, (_, cIdx) => cIdx + 2).map((col) => {
                      const cell = cells.find(c => c.dan === row && c.multiplier === col) || {
                        dan: row,
                        multiplier: col,
                        correctCount: 0,
                        attemptCount: 0
                      };
                      const s = getCellStats(cell);
                      const isSelected = selectedCell?.dan === row && selectedCell?.multiplier === col;

                      return (
                        <button
                          key={col}
                          onClick={() => handleCellClick(cell)}
                          className={`h-10 rounded-none font-mono font-bold text-xs transition-all border-2 border-[#141414] outline-none cursor-pointer flex flex-col items-center justify-center relative ${s.color} ${
                            isSelected ? 'ring-2 ring-indigo-500 scale-102 shadow-sm' : ''
                          }`}
                          id={`mastery-tile-${row}x${col}`}
                        >
                          <span className="font-black text-[13px] text-slate-900 leading-none">{cell.dan * cell.multiplier}</span>
                          <span className="text-[8px] opacity-75 leading-none mt-0.5">
                            {cell.attemptCount > 0 ? `${s.percentage}%` : '-'}
                          </span>
                          
                          {s.isGold && (
                            <span className="absolute top-0 right-0 text-[8px] leading-none p-0.5">
                              ★
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Color Legend */}
          <div className="flex flex-wrap items-center gap-4 mt-5 text-[10px] text-slate-500 font-mono font-black border-t-2 border-[#141414] pt-3">
            <span className="text-slate-600">LEGEND:</span>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-white border border-[#141414]"></span>
              <span>NO_RECORD</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-rose-200 border border-[#141414]"></span>
              <span>RE-STUDY (&lt;60%)</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-yellow-50 border border-[#141414]"></span>
              <span>GOOD (60%~84%)</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-neutral-100 border border-[#141414]"></span>
              <span>EXCELLENT (85%+)</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-amber-300 border border-[#141414]"></span>
              <span>GOLD_MASTER (100% &amp; x3)</span>
            </div>
          </div>
        </div>

        {/* Right: Selected block stats */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border-2 border-[#141414] p-5 min-h-[340px] flex flex-col justify-between">
            <AnimatePresence mode="wait">
              {selectedCell ? (
                <div
                  key={`${selectedCell.dan}-${selectedCell.multiplier}`}
                  className="flex flex-col h-full gap-4"
                >
                  <div>
                    <span className="inline-block bg-neutral-200 text-[#141414] text-[9px] font-mono font-black px-2 py-0.5 border border-[#141414] mb-1.5">
                      DETAILED_REPORT // 상세 분석
                    </span>
                    <h4 className="text-2xl font-black text-slate-900 font-mono select-none">
                      {selectedCell.dan} × {selectedCell.multiplier} = {selectedCell.dan * selectedCell.multiplier}
                    </h4>
                  </div>

                  <div className="space-y-2 bg-[#E4E3E0] p-4 border border-[#141414]">
                    <div className="flex justify-between items-center text-xs font-mono font-bold">
                      <span className="text-slate-600 uppercase">Total Attempts</span>
                      <span className="font-black text-slate-950">{selectedCell.attemptCount}회</span>
                    </div>
                    <div className="flex justify-between items-center text-xs font-mono font-bold">
                      <span className="text-slate-600 uppercase">Correct ANS</span>
                      <span className="font-black text-emerald-800">{selectedCell.correctCount}회</span>
                    </div>
                    <div className="flex justify-between items-center text-xs font-mono font-bold">
                      <span className="text-slate-600 uppercase">Wrong ANS</span>
                      <span className="font-black text-red-700">
                        {selectedCell.attemptCount - selectedCell.correctCount}회
                      </span>
                    </div>
                    
                    {selectedCell.attemptCount > 0 && (
                      <div className="border-t border-[#141414] pt-2 mt-1">
                        <div className="flex justify-between text-xs font-mono font-black">
                          <span className="text-slate-700">RATIO [%]</span>
                          <span className="text-slate-950">
                            {Math.round((selectedCell.correctCount / selectedCell.attemptCount) * 100)}%
                          </span>
                        </div>
                        <div className="w-full bg-white h-2border border-[#141414] h-2.5 mt-1.5 overflow-hidden p-0.5">
                          <div
                            className="h-full bg-[#141414]"
                            style={{ width: `${(selectedCell.correctCount / selectedCell.attemptCount) * 100}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-slate-700 leading-relaxed font-bold">
                    {selectedCell.attemptCount === 0 ? (
                      <span>💡 아직 이 격자 쌍을 한 번도 퀴즈에서 해결한 이력이 없습니다! 퀴즈 메뉴를 돌파하여 이 영역을 마스터하십시오.</span>
                    ) : selectedCell.correctCount === selectedCell.attemptCount ? (
                      <span className="text-emerald-700">🎉 정밀도 100%의 무결점 상태로 유지 중입니다! 이 추진력을 바탕으로 전역 골드 개통에 한발짝 더 나아가십시오.</span>
                    ) : (
                      <span className="text-amber-700">✏️ 가끔 오류가 관측되는 조합입니다! 오답 노트를 활용해 주기적으로 복기해주시면 완벽한 수치에 수렴하게 될 것입니다.</span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center text-slate-400 min-h-[280px] space-y-3">
                  <div className="w-12 h-12 border-2 border-[#141414] bg-[#E4E3E0] text-[#141414] flex items-center justify-center">
                    <Info className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-mono uppercase font-black text-xs text-slate-700">[GRID_STANDBY]</h4>
                    <p className="text-[11px] mt-1 text-slate-500 font-bold px-4 leading-relaxed">
                      구구단 마스터 메인 매트릭스의 특정 셀을 조준 클릭하십시오. 말하기 성우 듣기 및 오답 기록 통계를 획득할 수 있습니다.
                    </p>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Reset Confirmation Dialog */}
      <AnimatePresence>
        {showResetConfirm && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white border-4 border-[#141414] p-5 max-w-sm w-full space-y-4 rounded-none shadow-[4px_4px_0px_0px_#141414]"
            >
              <div className="flex gap-3 items-start">
                <div className="bg-rose-100 text-rose-700 p-2 border-2 border-[#141414]">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-mono font-black text-rose-700 text-sm uppercase">INITIATING DATA_WIPE // 경고</h4>
                  <p className="text-xs text-slate-700 mt-1.5 leading-relaxed font-bold">
                    지금까지 마스터한 구구단 타일 기록과 퀴즈 오답 통계가 완전히 삭제됩니다. 이 작업은 즉각 행해지며 복구가 불가합니다!
                  </p>
                </div>
              </div>
              <div className="flex gap-2 justify-end pt-2 text-xs font-mono font-black">
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="bg-white border-2 border-[#141414] text-neutral-900 px-4 py-2 transition-all cursor-pointer active:translate-y-0.5"
                  id="btn-reset-cancel"
                >
                  CANCEL
                </button>
                <button
                  onClick={handleResetData}
                  className="bg-red-500 text-white border-2 border-[#141414] px-4 py-2 transition-all cursor-pointer active:translate-y-0.5"
                  id="btn-reset-confirm"
                >
                  WIPE DATA
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
