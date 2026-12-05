import type { LaborType, MoodType } from '../types';

export interface LaborOption {
  value: LaborType;
  label: string;
  desc: string;
  wage: number;
  defaultStamp: string;
}

export interface MoodOption {
  value: MoodType;
  label: string;
  sound: string;
  bonusLabel?: string;
  bonus?: number;
}

export const LABOR_OPTIONS: LaborOption[] = [
  { value: 'weeding', label: '풀 뽑기', desc: '단순 반복 업무', wage: 1200, defaultStamp: '수고했어' },
  { value: 'subjugation', label: '토벌', desc: '힘든 과제·트러블 해결', wage: 3500, defaultStamp: '토벌 완료!' },
  { value: 'payday', label: '보수 날', desc: '월급·성과 달성', wage: 5000, defaultStamp: '보수 수령!' },
  { value: 'rest', label: '휴식', desc: '아무것도 안 함', wage: 500, defaultStamp: '휴식 최고' },
];

export const MOOD_OPTIONS: MoodOption[] = [
  { value: 'brave', label: '씩씩함', sound: '우라!' },
  { value: 'teary', label: '눈물 그렁그렁', sound: '으앙…', bonusLabel: '눈물 위로금', bonus: 700 },
  { value: 'blank', label: '영혼 가출', sound: '멍…', bonusLabel: '영혼 회수 수당', bonus: 400 },
  { value: 'happy', label: '행복함', sound: '하아~' },
];

export const REWARD_TAGS = [
  '따뜻한 이불',
  '달달한 간식',
  '늦잠',
  '뜨끈한 국물',
  '편의점 디저트',
  '반신욕',
  '동네 산책',
  '좋아하는 영상',
  '시원한 맥주 한 캔',
  '스스로 칭찬 한 마디',
];

export const EVENT_EXAMPLES = [
  '야근하고 집에 와서 편의점 푸딩을 먹었다',
  '회의에서 내 의견이 통과됐다',
  '하루 종일 메일만 정리했다',
  '버스를 놓쳐서 비 맞으며 걸었다',
];

export const laborOf = (v: LaborType) => LABOR_OPTIONS.find((o) => o.value === v)!;
export const moodOf = (v: MoodType) => MOOD_OPTIONS.find((o) => o.value === v)!;
