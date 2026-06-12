/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ActiveTab = 'learn' | 'quiz' | 'mastery' | 'errors';

export type VisualType = 'apple' | 'star' | 'circle' | 'cookie';

export interface MasteryCell {
  dan: number;
  multiplier: number;
  correctCount: number;
  attemptCount: number;
  lastAttemptTime?: string;
}

export interface WrongAnswer {
  dan: number;
  multiplier: number;
  wrongAnswer: number;
  correctAnswer: number;
  timestamp: string;
  count: number; // How many times it has been gotten wrong
}

export interface QuizQuestion {
  dan: number;
  multiplier: number;
  options: number[];
  answer: number;
}

export interface QuizStats {
  score: number;
  total: number;
  streak: number;
  maxStreak: number;
  timeLeft?: number; // For time-trial
  incorrectList: { dan: number; multiplier: number; wrongVal: number }[];
}

export interface HistoryItem {
  id: string;
  date: string;
  modeName: string;
  score: number;
  total: number;
  streak: number;
}

export interface HighScore {
  singleDan?: number; // if practice of a single dan, otherwise undefined for complex quiz
  type: 'single' | 'mix' | 'timeTrial';
  score: number;
  total?: number;
  date: string;
}
