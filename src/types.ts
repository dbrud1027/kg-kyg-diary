export type LaborType = 'weeding' | 'subjugation' | 'payday' | 'rest';
export type MoodType = 'brave' | 'teary' | 'blank' | 'happy';
export type ThemeCode = 'cream_grid' | 'pink_grid' | 'rain_blue' | 'foggy_beige';
export type WeatherIcon = 'sunny' | 'cloudy' | 'rainy' | 'rainbow';
export type CharacterId = 'shiro' | 'hachi' | 'usa';

export interface DiaryAnswers {
  labor: LaborType;
  event: string;
  mood: MoodType;
  rewards: string[];
}

/** 1단계 LLM 분석 결과 */
export interface AiAnalysis {
  themeCode: ThemeCode;
  weatherIcon: WeatherIcon;
  stampText: string;
  diaryTitle: string;
  diarySummary: string;
  imagePrompt: string;
}

export interface WageItem {
  label: string;
  amount: number;
}

/** 하루에 쓸 수 있는 일기 수 */
export const MAX_PER_DAY = 3;

export interface DiaryEntry {
  /** 일기 고유 id (예전 데이터는 dateKey 와 같음) */
  id: string;
  /** YYYY-MM-DD */
  dateKey: string;
  createdAt: number;
  updatedAt: number;
  answers: DiaryAnswers;
  analysis: AiAnalysis;
  characterId: CharacterId;
  /** 로컬 저장 시 base64 data URL */
  imageDataUrl?: string;
  /** Firebase Storage 업로드 시 다운로드 URL */
  imageUrl?: string;
  /** 실제 이미지 생성에 사용된 최종 프롬프트 */
  finalImagePrompt?: string;
  wage: number;
  wageItems: WageItem[];
  source: 'openai' | 'demo';
  imageError?: string;
}

export interface AppSettings {
  imageQuality: 'low' | 'medium' | 'high' | 'auto';
  /** 버튼·스티커 효과음 */
  sound: boolean;
  /** 배경음악 */
  bgm: boolean;
  /** 배경음악 크기 0~1 */
  bgmVolume: number;
  /** 효과음 크기 0~1 */
  sfxVolume: number;
}
