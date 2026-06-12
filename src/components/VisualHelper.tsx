/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { VisualType } from '../types';
import { Sparkles, ShoppingBag, Eye, Heart, ListPlus } from 'lucide-react';

interface VisualHelperProps {
  dan: number;
  multiplier: number;
}

export default function VisualHelper({ dan, multiplier }: VisualHelperProps) {
  const [visualType, setVisualType] = useState<VisualType>('apple');
  const [highlightedItem, setHighlightedItem] = useState<{ r: number; c: number } | null>(null);

  const getVisualIcon = (type: VisualType) => {
    switch (type) {
      case 'apple': return '🍎';
      case 'star': return '⭐';
      case 'cookie': return '🍪';
      case 'circle': return '🔵';
    }
  };

  const getVisualLabel = (type: VisualType) => {
    switch (type) {
      case 'apple': return '달콤한 사과';
      case 'star': return '반짝이는 별';
      case 'cookie': return '바삭한 쿠키';
      case 'circle': return '동글동글 구슬';
    }
  };

  // Construct addition formula: e.g. 3 x 4 -> 3 + 3 + 3 + 3 = 12
  const additionElements = Array.from({ length: multiplier }, () => dan);
  const additionFormulaText = additionElements.join(' + ') + ` = ${dan * multiplier}`;

  return (
    <div className="bg-[#E4E3E0] border-2 border-[#141414] p-4 flex flex-col gap-4 select-none" id="gugudan-visual-helper">
      
      {/* Top Controller */}
      <div className="flex flex-col gap-3 pb-3 border-b-2 border-[#141414]">
        <div>
          <h4 className="text-[#141414] font-black tracking-tight flex items-center gap-1.5 text-sm md:text-base uppercase font-mono">
            <Sparkles className="w-4 h-4 text-amber-500" />
            VISUALIZER // 시각 원리 도해기
          </h4>
          <p className="text-[10px] text-slate-700 font-bold uppercase mt-0.5">
            곱셈은 동일 계수를 반복 누산하는 편리한 연산 약속입니다.
          </p>
        </div>

        {/* Picker */}
        <div className="flex flex-wrap gap-1 bg-neutral-200 p-1 border-2 border-[#141414]">
          {(['apple', 'star', 'cookie', 'circle'] as VisualType[]).map((type) => (
            <button
              key={type}
              onClick={() => setVisualType(type)}
              className={`flex-1 px-2.5 py-1 text-[11px] font-mono font-black border transition-all flex items-center justify-center gap-1 cursor-pointer ${
                visualType === type
                  ? 'bg-[#141414] text-white border-[#141414]'
                  : 'text-[#141414] border-transparent hover:bg-neutral-300'
              }`}
              id={`btn-visual-type-${type}`}
            >
              <span>{getVisualIcon(type)}</span>
              <span className="hidden sm:inline text-[10px]">{getVisualLabel(type).split(' ')[1]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Visualization Canvas */}
      <div className="flex flex-col items-center justify-center py-4 bg-white border-2 border-[#141414]">
        <div className="text-center mb-4">
          <span className="inline-block bg-neutral-100 text-[#141414] text-[9px] font-mono font-black px-2 py-0.5 border border-[#141414] mb-1">
            {dan} × {multiplier} MATRIX
          </span>
          <h3 className="text-2xl font-black font-mono text-neutral-900 leading-none">
            {dan} × {multiplier} = {dan * multiplier}
          </h3>
        </div>

        {/* Dynamic Groups Layout: multiplier groups, each has dan items */}
        <div className="flex flex-wrap gap-2 justify-center items-stretch max-w-full px-2">
          {Array.from({ length: multiplier }).map((_, groupIdx) => (
            <div
              key={groupIdx}
              className="bg-[#E4E3E0] border-2 border-[#141414] p-2.5 flex flex-col items-center justify-between w-24 relative"
            >
              <span className="text-[9px] font-mono font-black text-slate-700 bg-white/60 px-1 border-b border-[#141414] w-full text-center mb-1.5 uppercase">
                GRP {groupIdx + 1}
              </span>
              
              <div className="grid grid-cols-2 gap-1 justify-center items-center w-full">
                {Array.from({ length: dan }).map((_, itemIdx) => {
                  const isHovered = highlightedItem?.r === groupIdx && highlightedItem?.c === itemIdx;
                  return (
                    <button
                      key={itemIdx}
                      onMouseEnter={() => setHighlightedItem({ r: groupIdx, c: itemIdx })}
                      onMouseLeave={() => setHighlightedItem(null)}
                      className="text-xl outline-none select-none p-0.5 transition-all flex items-center justify-center relative cursor-default"
                      title={`${groupIdx * dan + itemIdx + 1}`}
                    >
                      {getVisualIcon(visualType)}
                      <AnimatePresence>
                        {isHovered && (
                          <motion.span
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            className="absolute -top-6 bg-slate-800 text-white text-[9px] font-mono font-bold px-1 py-0.5 border border-white z-10 shadow-sm"
                          >
                            #{groupIdx * dan + itemIdx + 1}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </button>
                  );
                })}
              </div>
              
              <div className="mt-2 text-[9px] font-mono font-black text-slate-600 bg-white px-1.5 border border-[#141414]">
                SUM: {dan}
              </div>
            </div>
          ))}
        </div>

        {/* Counter Tip */}
        <p className="text-slate-500 text-[9px] mt-4 font-mono uppercase tracking-tight px-3 text-center">
          * 아이템 위에 포인터를 올리면 누계 산출이 즉시 인디케이터에 연계됩니다.
        </p>
      </div>

      {/* Addition Formula Explanation */}
      <div className="bg-white border-2 border-[#141414] p-3 flex flex-col md:flex-row items-start md:items-center gap-3">
        <div className="bg-[#141414] text-white p-2 flex items-center justify-center shrink-0">
          <ListPlus className="w-5 h-5" />
        </div>
        <div className="space-y-0.5 text-left">
          <h5 className="font-mono font-black uppercase text-xs text-neutral-950">REPEATED ADDITION PROOF // 누적 덧셈식 증명</h5>
          <p className="font-mono text-base font-black text-neutral-800 tracking-tight">
            {additionFormulaText}
          </p>
          <p className="text-[10px] text-slate-500 font-bold">
            {dan}을 <span className="text-red-600 font-extrabold">{multiplier}번</span> 반복하여 순차 축적한 합산값과 기하곱은 항등합니다.
          </p>
        </div>
      </div>
    </div>
  );
}
