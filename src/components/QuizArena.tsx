/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Trophy, Zap, RefreshCw, AlertTriangle, ArrowRight, Play, Hourglass } from 'lucide-react';
import { QuizQuestion, QuizStats, HighScore } from '../types';
import { addWrongRecord, updateMasteryScore, speakGugudan, saveHighscore, loadHighscores } from '../utils';

interface QuizArenaProps {
  onMasteryUpdate?: () => void;
}

export default function QuizArena({ onMasteryUpdate }: QuizArenaProps) {
  // Quiz Status Control
  const [activeQuizType, setActiveQuizType] = useState<'single' | 'mix' | 'timeTrial' | null>(null);
  const [targetSingleDan, setTargetSingleDan] = useState<number>(2);
  
  const [isQuizRunning, setIsQuizRunning] = useState<boolean>(false);
  const [currentQuestionsList, setCurrentQuestionsList] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  
  // Game states
  const [stats, setStats] = useState<QuizStats>({
    score: 0,
    total: 0,
    streak: 0,
    maxStreak: 0,
    incorrectList: []
  });

  const [timeLeft, setTimeLeft] = useState<number>(30); // Time for Speed Trail
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [correctOption, setCorrectOption] = useState<number | null>(null);
  const [hasAnswered, setHasAnswered] = useState<boolean>(false);
  const [isShowingFeedback, setIsShowingFeedback] = useState<boolean>(false);
  const [isCorrect, setIsCorrect] = useState<boolean>(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const feedbackTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load Highscores to display on selector screen
  const [highscores, setHighscores] = useState<HighScore[]>([]);
  useEffect(() => {
    setHighscores(loadHighscores());
  }, [isQuizRunning]);

  // Clean values on unmount
  useEffect(() => {
    return () => {
      stopInterval();
      if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
    };
  }, []);

  const stopInterval = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  // Helper: generates smart, mathematically rigorous distractors
  const generateDistractors = (dan: number, mult: number): number[] => {
    const ans = dan * mult;
    const potentials = new Set<number>([ans]);
    
    const candidatePool = [
      dan * (mult + 1),
      dan * (mult - 1),
      (dan + 1) * mult,
      (dan - 1) * mult,
      ans + dan,
      ans - dan,
      ans + 2,
      ans - 2,
      ans + 10,
      ans - 10,
      dan * mult + 5
    ];

    // Shuffle pool to add random options
    const filteredCandidates = candidatePool
      .filter((n) => n > 0 && n <= 100 && n !== ans)
      .sort(() => 0.5 - Math.random());

    for (const val of filteredCandidates) {
      if (potentials.size >= 4) break;
      potentials.add(val);
    }

    // Fallbacks if pool was somehow too tiny
    let fallbackOffset = 1;
    while (potentials.size < 4) {
      if (ans - fallbackOffset > 0) potentials.add(ans - fallbackOffset);
      potentials.add(ans + fallbackOffset);
      fallbackOffset++;
    }

    // Convert Set into array and shuffle
    return Array.from(potentials).sort(() => 0.5 - Math.random());
  };

  // Build Quiz Questions
  const buildQuiz = (type: 'single' | 'mix' | 'timeTrial', singleDanVal: number) => {
    const list: QuizQuestion[] = [];
    
    if (type === 'single') {
      // 9 Questions representing the chosen Dan
      const pool = Array.from({ length: 9 }, (_, idx) => idx + 1).sort(() => 0.5 - Math.random());
      pool.forEach((mult) => {
        list.push({
          dan: singleDanVal,
          multiplier: mult,
          options: generateDistractors(singleDanVal, mult),
          answer: singleDanVal * mult
        });
      });
    } else if (type === 'mix') {
      // 15 Random combinations from all Dans 2..9
      const allCombinations: { d: number; m: number }[] = [];
      for (let d = 2; d <= 9; d++) {
        for (let m = 1; m <= 9; m++) {
          allCombinations.push({ d, m });
        }
      }
      // Shuffle and pick 15
      const picked = allCombinations.sort(() => 0.5 - Math.random()).slice(0, 15);
      picked.forEach((comb) => {
        list.push({
          dan: comb.d,
          multiplier: comb.m,
          options: generateDistractors(comb.d, comb.m),
          answer: comb.d * comb.m
        });
      });
    } else {
      // Time trial infinite list fallback: pre-generate 50 random mixed questions
      const allCombinations: { d: number; m: number }[] = [];
      for (let i = 0; i < 50; i++) {
        const d = Math.floor(Math.random() * 8) + 2; // 2..9
        const m = Math.floor(Math.random() * 9) + 1; // 1..9
        allCombinations.push({ d, m });
      }
      allCombinations.forEach((comb) => {
        list.push({
          dan: comb.d,
          multiplier: comb.m,
          options: generateDistractors(comb.d, comb.m),
          answer: comb.d * comb.m
        });
      });
    }

    return list;
  };

  const startQuiz = (type: 'single' | 'mix' | 'timeTrial') => {
    const questions = buildQuiz(type, targetSingleDan);
    
    setCurrentQuestionsList(questions);
    setCurrentQuestionIndex(0);
    setStats({
      score: 0,
      total: type === 'timeTrial' ? 0 : questions.length,
      streak: 0,
      maxStreak: 0,
      incorrectList: []
    });
    
    setSelectedOption(null);
    setCorrectOption(null);
    setHasAnswered(false);
    setIsShowingFeedback(false);
    
    setActiveQuizType(type);
    setIsQuizRunning(true);

    if (type === 'timeTrial') {
      setTimeLeft(30);
      stopInterval();
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            stopInterval();
            handleQuizFinished(stats.score, stats.maxStreak, stats.incorrectList, true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  // Handle single question submissions
  const handleAnswerClick = (optionSelected: number) => {
    if (hasAnswered || isShowingFeedback) return;
    
    const currentQuestion = currentQuestionsList[currentQuestionIndex];
    const isAnsCorrect = optionSelected === currentQuestion.answer;
    
    setSelectedOption(optionSelected);
    setCorrectOption(currentQuestion.answer);
    setHasAnswered(true);
    setIsShowingFeedback(true);
    setIsCorrect(isAnsCorrect);

    // Dynamic auditory feedback and stats updates
    if (isAnsCorrect) {
      speakGugudan('딩동댕!');
      
      const newStreak = stats.streak + 1;
      setStats((prev) => ({
        ...prev,
        score: prev.score + 1,
        streak: newStreak,
        maxStreak: Math.max(prev.maxStreak, newStreak)
      }));
      
      // Update mastery score in database
      updateMasteryScore(currentQuestion.dan, currentQuestion.multiplier, true);
    } else {
      speakGugudan('삐!');
      
      setStats((prev) => ({
        ...prev,
        streak: 0,
        incorrectList: [...prev.incorrectList, { dan: currentQuestion.dan, multiplier: currentQuestion.multiplier, wrongVal: optionSelected }]
      }));
      
      // Update database models
      updateMasteryScore(currentQuestion.dan, currentQuestion.multiplier, false);
      addWrongRecord(currentQuestion.dan, currentQuestion.multiplier, optionSelected);
    }

    if (onMasteryUpdate) onMasteryUpdate();

    // Small delay to allow reading/seeing correction (900ms)
    feedbackTimeoutRef.current = setTimeout(() => {
      setIsShowingFeedback(false);
      setHasAnswered(false);
      setSelectedOption(null);
      setCorrectOption(null);

      if (activeQuizType === 'timeTrial') {
        // For time trial, append a new random question to keep the engine infinite
        const d = Math.floor(Math.random() * 8) + 2;
        const m = Math.floor(Math.random() * 9) + 1;
        setCurrentQuestionsList((prev) => [
          ...prev,
          {
            dan: d,
            multiplier: m,
            options: generateDistractors(d, m),
            answer: d * m
          }
        ]);
        setCurrentQuestionIndex((prev) => prev + 1);
      } else {
        // Standard quiz
        if (currentQuestionIndex + 1 < currentQuestionsList.length) {
          setCurrentQuestionIndex((prev) => prev + 1);
        } else {
          // Quiz finished!
          handleQuizFinished(
            isAnsCorrect ? stats.score + 1 : stats.score,
            Math.max(stats.maxStreak, isAnsCorrect ? stats.streak + 1 : 0),
            isAnsCorrect ? stats.incorrectList : [...stats.incorrectList, { dan: currentQuestion.dan, multiplier: currentQuestion.multiplier, wrongVal: optionSelected }],
            false
          );
        }
      }
    }, 1100);
  };

  const handleQuizFinished = (finalScore: number, finalMaxStreak: number, finalWrongs: any[], isTrialTimeout: boolean) => {
    setIsQuizRunning(false);
    stopInterval();

    const resultType = activeQuizType || 'mix';
    const totalCount = resultType === 'timeTrial' ? (finalScore + finalWrongs.length) : currentQuestionsList.length;

    // Save score to highscore boards
    saveHighscore({
      singleDan: resultType === 'single' ? targetSingleDan : undefined,
      type: resultType,
      score: finalScore,
      total: totalCount,
      date: new Date().toLocaleDateString('ko-KR')
    });
  };

  const getEncouragementPhrase = (score: number, total: number) => {
    if (total === 0) return '도전해보기!';
    const ratio = score / total;
    if (ratio === 1) return '🏆 최강의 구구단 스페셜 매직마스터!';
    if (ratio >= 0.8) return '🥇 대단한 우등생 명예 훈장!';
    if (ratio >= 0.5) return '🥈 쑥쑥 성장하는 견습 마술사!';
    return '🌱 복습 노트와 함께 한 번 더 용기 내어 도전해 봐요!';
  };

  const activeQuestion = currentQuestionsList[currentQuestionIndex];
  const progressRatio = activeQuizType === 'timeTrial' ? 100 : ((currentQuestionIndex) / currentQuestionsList.length) * 100;

  // Render high score specific to type
  const filterHighScoreText = (type: 'single' | 'mix' | 'timeTrial', dan?: number) => {
    const found = highscores.find(s => s.type === type && (type !== 'single' || s.singleDan === dan));
    if (!found) return '도전 기록 없음';
    if (type === 'timeTrial') return `최고 정답수: ${found.score}개`;
    return `최고 점수: ${found.score} / ${found.total}점`;
  };

  return (
    <div className="max-w-2xl mx-auto" id="quiz-arena-section">
      <AnimatePresence mode="wait">
        {!isQuizRunning ? (
          /* LEVEL / SELECTION SCREEN */
          <div className="space-y-6">
            <div className="text-center space-y-1.5 select-none">
              <span className="inline-block bg-neutral-200 text-[#141414] text-[10px] font-mono font-black px-2.5 py-1 border border-[#141414] uppercase">
                GUGUDAN_LEVEL_CHALLENGE // 연산 검증 모듈
              </span>
              <h3 className="text-2xl font-black text-neutral-900 uppercase font-mono tracking-tight">QUIZ TYPE SELECTION</h3>
              <p className="text-xs text-slate-500 font-semibold max-w-lg mx-auto">
                가장 흥미진진한 주행 트랙을 결정하여 즉시 평가 프로토콜을 개시하십시오.
              </p>
            </div>

            {/* Selection Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
              {/* Option 1: Single Dan */}
              <div className="bg-white border-2 border-[#141414] p-4 flex flex-col justify-between min-h-[300px]">
                <div className="space-y-3">
                  <div className="w-10 h-10 border-2 border-[#141414] bg-[#141414] text-[#E4E3E0] flex items-center justify-center">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-mono uppercase font-black text-xs text-neutral-900 tracking-tight">단별 집중 연습 [SGL-DAN]</h4>
                    <p className="text-[9px] font-mono font-black text-[#141414] bg-indigo-50 px-1.5 py-0.5 border border-[#141414] max-w-max mt-1">
                      RECORD: {filterHighScoreText('single', targetSingleDan)}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed font-bold">
                    지정한 특정 구구단만 대상으로 총 9문제를 출고합니다. 집중 마스터에 탁월합니다.
                  </p>
                  
                  {/* Dan choice picker */}
                  <div className="pt-2">
                    <label className="text-[9px] uppercase font-mono font-black text-slate-400 block mb-1">CHOOSE_DAN:</label>
                    <select
                      value={targetSingleDan}
                      onChange={(e) => setTargetSingleDan(Number(e.target.value))}
                      className="bg-white border-2 border-[#141414] px-2 py-1.5 text-xs font-mono font-black text-slate-900 outline-none w-full"
                    >
                      {Array.from({ length: 8 }, (_, idx) => idx + 2).map((num) => (
                        <option key={num} value={num}>{num}단 집중 검증</option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  onClick={() => startQuiz('single')}
                  className="w-full bg-[#141414] text-white font-mono font-black py-2.5 text-xs border-2 border-[#141414] transition-all cursor-pointer flex items-center justify-center gap-1.5 mt-4 active:translate-y-0.5"
                  id="btn-quiz-start-single"
                >
                  <Play className="w-3.5 h-3.5 fill-white stroke-transparent" />
                  연습 트랙 시작
                </button>
              </div>

              {/* Option 2: All Mixed Quiz */}
              <div className="bg-white border-2 border-[#141414] p-4 flex flex-col justify-between min-h-[300px]">
                <div className="space-y-3">
                  <div className="w-10 h-10 border-2 border-[#141414] bg-[#141414] text-[#E4E3E0] flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-mono uppercase font-black text-xs text-neutral-900 tracking-tight">종합 믹스 테스트 [MIX-SYS]</h4>
                    <p className="text-[9px] font-mono font-black text-[#141414] bg-indigo-50 px-1.5 py-0.5 border border-[#141414] max-w-max mt-1">
                      RECORD: {filterHighScoreText('mix')}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed font-bold">
                    2단부터 9단 전역에서 무작위 추출한 총 15문항을 순차 출격합니다. 종합 능력을 가립니다.
                  </p>
                </div>

                <button
                  onClick={() => startQuiz('mix')}
                  className="w-full bg-[#141414] text-white font-mono font-black py-2.5 text-xs border-2 border-[#141414] transition-all cursor-pointer flex items-center justify-center gap-1.5 mt-4 active:translate-y-0.5"
                  id="btn-quiz-start-mix"
                >
                  <Play className="w-3.5 h-3.5 fill-white stroke-transparent" />
                  종합 테스트 가동
                </button>
              </div>

              {/* Option 3: Time Attack Trial */}
              <div className="bg-white border-2 border-[#141414] p-4 flex flex-col justify-between min-h-[300px]">
                <div className="space-y-3">
                  <div className="w-10 h-10 border-2 border-[#141414] bg-[#141414] text-[#E4E3E0] flex items-center justify-center">
                    <Zap className="w-5 h-5 fill-amber-300 stroke-transparent" />
                  </div>
                  <div>
                    <h4 className="font-mono uppercase font-black text-xs text-neutral-900 tracking-tight">30초 타임어택 [T-ATTACK]</h4>
                    <p className="text-[9px] font-mono font-black text-[#141414] bg-indigo-50 px-1.5 py-0.5 border border-[#141414] max-w-max mt-1">
                      RECORD: {filterHighScoreText('timeTrial')}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed font-bold">
                    제한시간 30초 내에 격파 속도를 겨룹니다. 정답 시 추가 시간을 얻지 못하니 신속정확해야 합니다!
                  </p>
                </div>

                <button
                  onClick={() => startQuiz('timeTrial')}
                  className="w-full bg-[#141414] text-white font-mono font-black py-2.5 text-xs border-2 border-[#141414] transition-all cursor-pointer flex items-center justify-center gap-1.5 mt-4 active:translate-y-0.5"
                  id="btn-quiz-start-time"
                >
                  <Zap className="w-3.5 h-3.5 fill-white stroke-transparent" />
                  시한 격파 격발
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ACTIVE PLAYING CONTAINER */
          <div className="bg-white border-2 border-[#141414] p-5 md:p-6 select-none relative">
            {/* Active Header Info */}
            <div className="flex items-center justify-between border-b-2 border-[#141414] pb-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-black uppercase text-[#141414]">
                  {activeQuizType === 'single' && `SGL-DAN: ${targetSingleDan}D`}
                  {activeQuizType === 'mix' && 'MIX-STABLE_RUN'}
                  {activeQuizType === 'timeTrial' && 'TIME_TRIAL // LIMIT_30S'}
                </span>
                
                {stats.streak >= 2 && (
                  <span className="bg-[#141414] text-white px-2 py-0.5 text-[9px] font-mono font-black uppercase flex items-center gap-0.5 border border-[#141414]">
                    <Zap className="w-3 h-3 fill-amber-300 stroke-transparent" />
                    {stats.streak}_COMBO
                  </span>
                )}
              </div>

              {/* Time display or Step Indicator */}
              {activeQuizType === 'timeTrial' ? (
                <div className="flex items-center gap-1.5 text-xs font-mono font-black text-rose-600 bg-rose-50 px-2.5 py-1 border-2 border-rose-600">
                  <Hourglass className="w-3.5 h-3.5 animate-spin" />
                  <span>TIME: {timeLeft}s</span>
                </div>
              ) : (
                <div className="text-xs font-mono font-black text-neutral-800">
                  STEP: {currentQuestionIndex + 1} / {currentQuestionsList.length}
                </div>
              )}
            </div>

            {/* Standard progress visual bar */}
            {activeQuizType !== 'timeTrial' && (
              <div className="w-full bg-neutral-200 h-2 border border-[#141414] mb-4">
                <div
                  className="bg-[#141414] h-full transition-all duration-300"
                  style={{ width: `${progressRatio}%` }}
                />
              </div>
            )}

            {/* Active Formula Question Area */}
            {activeQuestion && (
              <div className="flex flex-col items-center justify-center py-6 border-2 border-[#141414] bg-[#E4E3E0] mb-4">
                <div className="text-center space-y-1">
                  <div className="text-[12px] font-mono font-black text-slate-500 uppercase tracking-wider leading-none">
                    CALCULATING {activeQuestion.dan} × {activeQuestion.multiplier} =
                  </div>
                  <h1 className="text-5xl md:text-6xl font-black font-mono text-neutral-900 tracking-tighter leading-none select-none">
                    {activeQuestion.dan} × {activeQuestion.multiplier} = ?
                  </h1>
                </div>
              </div>
            )}

            {/* Multiple Choices Grid */}
            {activeQuestion && (
              <div className="grid grid-cols-2 gap-2 max-w-md mx-auto w-full pt-1">
                {activeQuestion.options.map((option, index) => {
                  const isOptSelected = selectedOption === option;
                  const isOptCorrect = correctOption === option;
                  
                  let btnStyle = 'border-[#141414] hover:bg-neutral-100 bg-white text-slate-900';
                  
                  if (hasAnswered) {
                    if (isOptCorrect) {
                      btnStyle = 'border-[#141414] bg-emerald-300 text-neutral-950 font-black';
                    } else if (isOptSelected) {
                      btnStyle = 'border-[#141414] bg-red-400 text-neutral-950';
                    } else {
                      btnStyle = 'opacity-40 border-[#141414] bg-neutral-200 text-slate-400';
                    }
                  }

                  return (
                    <button
                      key={index}
                      disabled={hasAnswered}
                      onClick={() => handleAnswerClick(option)}
                      className={`py-3 md:py-4 px-3 border-2 transition-all font-mono font-black text-lg cursor-pointer flex items-center justify-center h-16 active:translate-y-0.5 ${btnStyle}`}
                      id={`quiz-option-${index}`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Answer Toast Message Panel */}
            <div className="h-10 text-center flex items-center justify-center mt-3 font-mono">
              <AnimatePresence>
                {isShowingFeedback && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className={`font-black text-[11px] px-3 py-1 border-2 border-[#141414] ${
                      isCorrect ? 'text-emerald-800 bg-emerald-200' : 'text-rose-800 bg-rose-200'
                    }`}
                  >
                    {isCorrect ? (
                      <span>★ CORRECT // 참 잘했습니다. 다음 계산 단계로 진행합니다.</span>
                    ) : (
                      <span>
                        ★ FALSE // 오답 기록. 올바른 정답 연산값은 [{activeQuestion.answer}] 입니다.
                      </span>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            {/* Abandon Button */}
            <button
              onClick={() => {
                stopInterval();
                setIsQuizRunning(false);
                setActiveQuizType(null);
              }}
              className="mt-2 text-[10px] font-mono leading-none font-bold uppercase tracking-tight text-red-600 hover:underline max-w-max mx-auto block cursor-pointer"
              id="btn-quiz-quit"
            >
              [ABANDON] 도전 종료 및 기권
            </button>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
