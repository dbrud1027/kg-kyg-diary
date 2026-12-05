import type { DiaryAnswers, DiaryEntry, LaborType, WageItem } from '../types';
import { laborOf, moodOf } from '../data/questions';
import { addDays } from './date';

const LABOR_POINTS: Record<LaborType, number> = { weeding: 1, subjugation: 3, payday: 2, rest: 1 };

export const RANKS = [
  { min: 0, name: '풀 뽑기 견습생', badge: '견습' },
  { min: 1, name: '풀 뽑기 검정 5급', badge: '5급' },
  { min: 6, name: '풀 뽑기 검정 4급', badge: '4급' },
  { min: 14, name: '풀 뽑기 검정 3급', badge: '3급' },
  { min: 26, name: '토벌대 2급', badge: '2급' },
  { min: 45, name: '토벌대 1급', badge: '1급' },
  { min: 70, name: '전설의 토벌 마스터', badge: '특급' },
];

/** dateKey 기준, 그 날짜로 끝나는 연속 기록 일수 (그 날짜 포함) */
export function streakEndingAt(dateKey: string, entries: DiaryEntry[]) {
  const keys = new Set(entries.map((e) => e.dateKey));
  keys.add(dateKey);
  let n = 0;
  let k = dateKey;
  while (keys.has(k)) {
    n++;
    k = addDays(k, -1);
  }
  return n;
}

export function computeWage(answers: DiaryAnswers, dateKey: string, others: DiaryEntry[]): WageItem[] {
  const items: WageItem[] = [];
  const labor = laborOf(answers.labor);
  items.push({ label: `${labor.label} 기본 보수`, amount: labor.wage });
  const mood = moodOf(answers.mood);
  if (mood.bonus && mood.bonusLabel) items.push({ label: mood.bonusLabel, amount: mood.bonus });
  if (answers.event.trim().length >= 15) items.push({ label: '성실 기록 수당', amount: 300 });
  const streak = streakEndingAt(
    dateKey,
    others.filter((e) => e.dateKey !== dateKey),
  );
  if (streak >= 2) items.push({ label: `연속 ${streak}일 기록 수당`, amount: Math.min(streak, 10) * 100 });
  return items;
}

export const sumWage = (items: WageItem[]) => items.reduce((a, b) => a + b.amount, 0);

export function rankOf(entries: DiaryEntry[]) {
  const points = entries.reduce((a, e) => a + LABOR_POINTS[e.answers.labor], 0);
  let idx = 0;
  RANKS.forEach((r, i) => {
    if (points >= r.min) idx = i;
  });
  const cur = RANKS[idx];
  const next = RANKS[idx + 1];
  const progress = next ? (points - cur.min) / (next.min - cur.min) : 1;
  return { points, rank: cur, next, progress, toNext: next ? next.min - points : 0 };
}

export const totalWage = (entries: DiaryEntry[]) => entries.reduce((a, e) => a + (e.wage || 0), 0);

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
