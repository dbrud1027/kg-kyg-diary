import type { LaborType, MoodType, ThemeCode, WeatherIcon } from '../types';
import type { StickerArt } from '../components/Art';

export interface ThemeDef {
  code: ThemeCode;
  label: string;
  /** 손글씨 잉크 색 */
  ink: string;
  /** 보조 텍스트 색 */
  subInk: string;
  /** 앱 배경(페이지 바깥) 색 */
  backdrop: string;
  /** 크레파스 테두리 색 (바깥 / 안쪽) */
  frame: string;
  frame2: string;
}

export const THEMES: Record<ThemeCode, ThemeDef> = {
  cream_grid: { code: 'cream_grid', label: '크림 모눈종이', ink: '#5a3a22', subInk: '#a07a55', backdrop: '#fbefd9', frame: '#f2c94c', frame2: '#f4a9b8' },
  pink_grid: { code: 'pink_grid', label: '분홍 모눈종이', ink: '#7a3b4a', subInk: '#c07e8c', backdrop: '#fbe6e6', frame: '#f19bb0', frame2: '#f2c94c' },
  rain_blue: { code: 'rain_blue', label: '빗방울 하늘 종이', ink: '#24345e', subInk: '#6f86ad', backdrop: '#dcebf5', frame: '#8fbde0', frame2: '#bcd9ee' },
  foggy_beige: { code: 'foggy_beige', label: '안개 베이지 종이', ink: '#5b5852', subInk: '#9a948a', backdrop: '#e6e0d6', frame: '#b3aa9c', frame2: '#d1c9bc' },
};

/** 멘탈 → 기본 테마/날씨/잉크 */
export const MOOD_THEME: Record<MoodType, ThemeCode> = {
  brave: 'cream_grid',
  happy: 'pink_grid',
  teary: 'rain_blue',
  blank: 'foggy_beige',
};

export const MOOD_WEATHER: Record<MoodType, WeatherIcon> = {
  brave: 'sunny',
  happy: 'rainbow',
  teary: 'rainy',
  blank: 'cloudy',
};

export const MOOD_INK: Record<MoodType, string> = {
  brave: '#5a3a22',
  happy: '#7a3b4a',
  teary: '#24345e',
  blank: '#5b5852',
};

/** 기본(대체) SVG 스티커 종류 */
export type StickerKind =
  | 'star'
  | 'sparkle'
  | 'onigiri'
  | 'flexArm'
  | 'heart'
  | 'flower'
  | 'pudding'
  | 'clover'
  | 'raindrop'
  | 'umbrella'
  | 'bandage'
  | 'tissue'
  | 'spiral'
  | 'cloud'
  | 'soul'
  | 'teacup';

/** 멘탈 → 모서리 데코 스티커 세트 (public/images/ui/st-*.png) */
export const MOOD_STICKERS: Record<MoodType, StickerArt[]> = {
  brave: ['st-star', 'st-onigiri', 'st-flexarm'],
  happy: ['st-heart', 'st-flower', 'st-pudding'],
  teary: ['st-raindrop', 'st-umbrella', 'st-tissue'],
  blank: ['st-soul', 'st-spiral', 'st-teacup'],
};

export interface StampStyle {
  shape: 'circle' | 'burst' | 'rect' | 'cloud';
  color: string;
  icon: 'leaf' | 'sword' | 'coin' | 'moon';
  caption: string;
}

/** 노동 유형 → 노동 확인 도장 */
export const LABOR_STAMP: Record<LaborType, StampStyle> = {
  weeding: { shape: 'circle', color: '#3f8a4f', icon: 'leaf', caption: '풀 뽑기 확인' },
  subjugation: { shape: 'burst', color: '#d2453b', icon: 'sword', caption: '토벌 인증' },
  payday: { shape: 'rect', color: '#c9861a', icon: 'coin', caption: '보수 지급' },
  rest: { shape: 'cloud', color: '#5a74b8', icon: 'moon', caption: '휴식 허가' },
};

export const WEATHER_LABEL: Record<WeatherIcon, string> = {
  sunny: '맑음',
  cloudy: '흐림',
  rainy: '비',
  rainbow: '무지개',
};
