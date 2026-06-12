/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { loadWrongRecords, saveWrongRecords, resolveWrongRecord, speakGugudan, updateMasteryScore } from '../utils';
import { WrongAnswer } from '../types';
import { Trash2, BookOpen, AlertCircle, CheckCircle2, RotateCcw, Volume2, Sparkles } from 'lucide-react';

interface ErrorNotesProps {
  onRefreshData?: () => void;
}

export default function ErrorNotes({ onRefreshData }: ErrorNotesProps) {
  const [wrongs, setWrongs] = useState<WrongAnswer[]>([]);
  const [activePracticeIndex, setActivePracticeIndex] = useState<number | null>(null);
  const [practiceAnswer, setPracticeAnswer] = useState<string>('');
  const [practiceFeedback, setPracticeFeedback] = useState<{ isCorrect: boolean; show: boolean } | null>(null);

  useEffect(() => {
    setWrongs(loadWrongRecords());
  }, []);

  const handleClearAllWrongs = () => {
    saveWrongRecords([]);
    setWrongs([]);
    if (onRefreshData) onRefreshData();
  };

  const handleSpeakError = (item: WrongAnswer) => {
    speakGugudan(`${item.dan} 곱하기 ${item.multiplier}은 원래 ${item.correctAnswer}입니다. 실수를 줄여봅시다!`);
  };

  const handleStartPractice = (index: number) => {
    setActivePracticeIndex(index);
    setPracticeAnswer('');
    setPracticeFeedback(null);
  };

  const handleSubmitPractice = (e: React.FormEvent, item: WrongAnswer) => {
    e.preventDefault();
    const parsedAns = parseInt(practiceAnswer);
    const isCorrectAns = parsedAns === item.correctAnswer;

    setPracticeFeedback({
      isCorrect: isCorrectAns,
      show: true
    });

    if (isCorrectAns) {
      speakGugudan('정답입니다! 너무 잘 하셨어요!');
      updateMasteryScore(item.dan, item.multiplier, true);
      
      // Remove wrong record after 1.5 seconds delay
      setTimeout(() => {
        resolveWrongRecord(item.dan, item.multiplier);
        const refreshed = loadWrongRecords();
        setWrongs(refreshed);
        setActivePracticeIndex(null);
        setPracticeFeedback(null);
        if (onRefreshData) onRefreshData();
      }, 1500);
    } else {
      speakGugudan('아닙니다, 다시 한번 깊이 생각해보세요!');
      updateMasteryScore(item.dan, item.multiplier, false);
      
      // Let them retry or see the correct option
      setTimeout(() => {
        setPracticeFeedback(null);
      }, 1500);
    }
  };

  return (
    <div className="space-y-6" id="error-notes-section">
      {/* Header and Quick Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#141414] pb-3">
        <div>
          <h3 className="font-mono font-black text-neutral-900 text-sm flex items-center gap-1.5 uppercase">
            <BookOpen className="w-4 h-4 text-rose-600" />
            WRONG_NOTES_ARCHIVE // 오답 분석 노트
          </h3>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            퀴즈에서 확인된 모든 불일치 오답 매칭 연산을 아카이빙합니다. 해결 시 리스트에서 즉각 배제됩니다.
          </p>
        </div>

        {wrongs.length > 0 && (
          <button
            onClick={handleClearAllWrongs}
            className="text-red-600 hover:bg-rose-50 font-mono font-black text-[10px] px-3 py-1.5 border-2 border-[#141414] transition-all flex items-center gap-1 cursor-pointer active:translate-y-0.5"
            id="btn-clear-all-wrongs"
          >
            <Trash2 className="w-3.5 h-3.5" />
            CLEAR_ALL
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {wrongs.length === 0 ? (
          /* EMPTY STATE */
          <div className="border-4 border-dashed border-[#141414] bg-white p-10 text-center max-w-lg mx-auto flex flex-col items-center justify-center space-y-3 shadow-[4px_4px_0px_0px_#141414]">
            <div className="w-12 h-12 border-2 border-[#141414] bg-emerald-100 text-[#141414] flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-800" />
            </div>
            <div>
              <h4 className="font-mono uppercase font-black text-xs text-neutral-900 tracking-tight">SYSTEM_CLEAN: 0_ERRORS</h4>
              <p className="text-xs text-slate-500 font-bold mt-1.5 px-4 leading-relaxed">
                축하합니다! 현재 미해결 오답 오류 기록이 관측되지 않았습니다. 지속적으로 퀴즈 도전을 통해 실력을 완전무결한 오차율 0%로 다듬으십시오.
              </p>
            </div>
          </div>
        ) : (
          /* SCROLLABLE WRONGS CARDS */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {wrongs.map((item, index) => {
              const isPracticing = activePracticeIndex === index;
              return (
                <div
                  key={`${item.dan}-${item.multiplier}`}
                  className={`bg-white border-2 border-[#141414] p-4 flex flex-col justify-between transition-all rounded-none relative shadow-[2px_2px_0px_0px_#141414] ${
                    isPracticing ? 'ring-2 ring-indigo-500 scale-102 bg-neutral-50/50' : ''
                  }`}
                  id={`wrong-card-${item.dan}x${item.multiplier}`}
                >
                  <div className="flex justify-between items-start gap-2 mb-3">
                    <div>
                      <span className="text-[9px] font-mono font-black text-rose-700 bg-rose-50 px-1.5 py-0.5 border border-[#141414] select-none">
                        ERR COUNT: {item.count}
                      </span>
                      <h4 className="text-xl font-mono font-black text-neutral-900 mt-1.5 select-none">
                        {item.dan} × {item.multiplier}
                      </h4>
                    </div>

                    <div className="flex gap-1">
                      <button
                        onClick={() => handleSpeakError(item)}
                        className="p-1.5 border border-transparent hover:border-[#141414] hover:bg-[#E4E3E0] rounded-none cursor-pointer text-slate-600"
                        title="TTS 들어보기"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <AnimatePresence mode="wait">
                    {isPracticing ? (
                      /* ACTIVE PRACTICE QUIZ FORM */
                      <form
                        onSubmit={(e) => handleSubmitPractice(e, item)}
                        className="space-y-3 mt-2 bg-[#E4E3E0] p-4 border border-[#141414]"
                      >
                        <label className="text-[9px] font-mono font-black text-slate-700 uppercase block">
                          REQUEST_ANSWER: {item.dan} × {item.multiplier} = ?
                        </label>
                        <div className="flex gap-1">
                          <input
                            type="number"
                            required
                            pattern="\d*"
                            autoFocus
                            value={practiceAnswer}
                            onChange={(e) => setPracticeAnswer(e.target.value)}
                            placeholder="곱셈 결과..."
                            className="bg-white border-2 border-[#141414] px-2 py-1 font-mono font-black text-neutral-900 text-xs outline-none w-full"
                          />
                          <button
                            type="submit"
                            className="bg-[#141414] text-white border-2 border-[#141414] font-mono font-black text-xs px-3 py-1 cursor-pointer"
                          >
                            RUN
                          </button>
                        </div>

                        {practiceFeedback && (
                          <div className={`text-[10px] font-mono font-black mt-1 text-center ${
                            practiceFeedback.isCorrect ? 'text-emerald-800' : 'text-rose-800'
                          }`}>
                            {practiceFeedback.isCorrect ? (
                              <span>★ SUCCESS // 오답 데이터에서 영구 격리 중...</span>
                            ) : (
                              <span>★ FALSE // 올바른 값을 계산 후 재등록하십시오.</span>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => setActivePracticeIndex(null)}
                          className="text-[9px] text-red-600 hover:underline uppercase block text-right mt-1 font-mono font-bold cursor-pointer"
                        >
                          [ABORT]
                        </button>
                      </form>
                    ) : (
                      /* STATIC STATS AND DETAILS */
                      <div className="space-y-3 font-mono">
                        <div className="bg-neutral-100 p-2 border border-[#141414] text-[10px] font-bold space-y-1 text-slate-600 select-none">
                          <div className="flex justify-between">
                            <span>SUBMITTED_WRONG:</span>
                            <span className="text-rose-700 line-through font-black">{item.wrongAnswer}</span>
                          </div>
                          <div className="flex justify-between border-t border-slate-300 pt-1">
                            <span>CORRECT_SOLUTION:</span>
                            <span className="text-emerald-700 font-black">{item.correctAnswer}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-[#141414] pt-2">
                          <span className="text-[10px] text-slate-400 font-medium select-none">
                            DATE: {new Date(item.timestamp).toLocaleDateString('ko-KR')}
                          </span>
                          
                          <button
                            onClick={() => handleStartPractice(index)}
                            className="bg-[#141414] text-white border-2 border-[#141414] font-mono font-black text-[10px] px-2.5 py-1 ease-in-out transition-all flex items-center gap-1 cursor-pointer active:translate-y-0.5"
                          >
                            <Sparkles className="w-3 h-3 fill-amber-300 stroke-transparent" />
                            RE-CHALLENGE
                          </button>
                        </div>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
