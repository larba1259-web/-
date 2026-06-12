/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MasteryCell, WrongAnswer, HighScore } from './types';

// Convert a number into Sino-Korean pronunciation text (e.g., 24 -> 이십사)
export function getSinoKorean(n: number): string {
  const units = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  if (n === 0) return '영';
  if (n < 10) return units[n];
  if (n === 10) return '십';
  
  const tenDigit = Math.floor(n / 10);
  const unitDigit = n % 10;
  
  const tenPrefix = tenDigit === 1 ? '' : units[tenDigit];
  const tenStr = tenPrefix + '십';
  const unitStr = units[unitDigit];
  return tenStr + unitStr;
}

// Convert multiplication into rhythmic Gugudan verbal expression
// e.g., 2 x 1 = 2 -> "이 일은 이"
// e.g., 3 x 4 = 12 -> "삼 사 십이"
export function getGugudanRhythmText(dan: number, multiplier: number): string {
  const danStr = getSinoKorean(dan);
  const result = dan * multiplier;
  const resultStr = getSinoKorean(result);
  
  if (multiplier === 1) {
    return `${danStr} 일은 ${danStr}`;
  }
  
  const multStr = getSinoKorean(multiplier);
  return `${danStr} ${multStr} ${resultStr}`;
}

// Speak text using Web Speech Synthesis API in Korean
let synthUtterance: SpeechSynthesisUtterance | null = null;
export function speakGugudan(text: string, onStart?: () => void, onEnd?: () => void) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;

  // Cancel any ongoing speaking
  window.speechSynthesis.cancel();

  synthUtterance = new SpeechSynthesisUtterance(text);
  synthUtterance.lang = 'ko-KR';
  synthUtterance.rate = 0.95; // Slightly slower, cute and friendly tempo for children
  synthUtterance.pitch = 1.1; // Friendly higher pitch

  // Try to find a high-quality Korean voice
  const voices = window.speechSynthesis.getVoices();
  const koVoice = voices.find(v => v.lang.startsWith('ko'));
  if (koVoice) {
    synthUtterance.voice = koVoice;
  }

  if (onStart) synthUtterance.onstart = onStart;
  if (onEnd) synthUtterance.onend = onEnd;

  window.speechSynthesis.speak(synthUtterance);
}

// Cancel ongoing speech synthesis
export function stopSpeaking() {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

// Storage Keys
const MASTERY_KEY = 'gugudan_mastery';
const WRONG_RECORDS_KEY = 'gugudan_wrongs';
const HIGHSCORES_KEY = 'gugudan_highscores';

// Save/Load Mastery data - Tracks accuracy for every combination
export function loadMasteryData(): MasteryCell[] {
  try {
    const raw = localStorage.getItem(MASTERY_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load mastery data', e);
  }
  
  // Default values: initialize for 2..9 x 1..9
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
  return defaultMastery;
}

export function saveMasteryData(data: MasteryCell[]) {
  try {
    localStorage.setItem(MASTERY_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save mastery data', e);
  }
}

// Record an attempt (correct or incorrect)
export function updateMasteryScore(dan: number, multiplier: number, isCorrect: boolean) {
  const current = loadMasteryData();
  const cell = current.find(c => c.dan === dan && c.multiplier === multiplier);
  if (cell) {
    cell.attemptCount += 1;
    if (isCorrect) {
      cell.correctCount += 1;
    }
    cell.lastAttemptTime = new Date().toISOString();
  } else {
    current.push({
      dan,
      multiplier,
      correctCount: isCorrect ? 1 : 0,
      attemptCount: 1,
      lastAttemptTime: new Date().toISOString()
    });
  }
  saveMasteryData(current);
}

// Save/Load incorrect answers list (오답 노트)
export function loadWrongRecords(): WrongAnswer[] {
  try {
    const raw = localStorage.getItem(WRONG_RECORDS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load wrongs', e);
  }
  return [];
}

export function saveWrongRecords(data: WrongAnswer[]) {
  try {
    localStorage.setItem(WRONG_RECORDS_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save wrongs', e);
  }
}

// Add incorrect records or increment incorrect count
export function addWrongRecord(dan: number, multiplier: number, userWrongAns: number) {
  const records = loadWrongRecords();
  const existing = records.find(r => r.dan === dan && r.multiplier === multiplier);
  const correctVal = dan * multiplier;
  
  if (existing) {
    existing.wrongAnswer = userWrongAns;
    existing.count += 1;
    existing.timestamp = new Date().toISOString();
  } else {
    records.push({
      dan,
      multiplier,
      wrongAnswer: userWrongAns,
      correctAnswer: correctVal,
      timestamp: new Date().toISOString(),
      count: 1
    });
  }
  saveWrongRecords(records);
}

// Remove incorrect answer when the user correctly solves it during review
export function resolveWrongRecord(dan: number, multiplier: number) {
  const records = loadWrongRecords();
  const filtered = records.filter(r => !(r.dan === dan && r.multiplier === multiplier));
  saveWrongRecords(filtered);
}

// General High Scores for Custom/Mix levels
export function loadHighscores(): HighScore[] {
  try {
    const raw = localStorage.getItem(HIGHSCORES_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load highscores', e);
  }
  return [];
}

export function saveHighscore(score: HighScore) {
  const current = loadHighscores();
  // Check if there is an existing score for self record
  const matchedIndex = current.findIndex(s => {
    if (s.type !== score.type) return false;
    if (s.type === 'single' && s.singleDan !== score.singleDan) return false;
    return true;
  });

  if (matchedIndex > -1) {
    if (score.score > current[matchedIndex].score) {
      current[matchedIndex] = score;
    }
  } else {
    current.push(score);
  }
  localStorage.setItem(HIGHSCORES_KEY, JSON.stringify(current));
}
