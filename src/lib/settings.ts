import type { AppSettings } from '../types';

const KEY = 'labor-diary:settings';

export const DEFAULT_SETTINGS: AppSettings = {
  imageQuality: 'medium',
  sound: true,
  bgm: true,
  bgmVolume: 0.2,
  sfxVolume: 0.8,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    // 예전 버전에 남아 있던 키·모델·캐릭터 설정은 정리한다 (캐릭터는 이제 일기마다 고름)
    const { imageQuality, sound, bgm, bgmVolume, sfxVolume } = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } as AppSettings;
    const vol = (v: unknown, d: number) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : d);
    const clean = {
      imageQuality,
      sound: sound !== false,
      bgm: bgm !== false,
      bgmVolume: vol(bgmVolume, DEFAULT_SETTINGS.bgmVolume),
      sfxVolume: vol(sfxVolume, DEFAULT_SETTINGS.sfxVolume),
    };
    localStorage.setItem(KEY, JSON.stringify(clean));
    return clean;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: AppSettings) {
  localStorage.setItem(KEY, JSON.stringify(s));
}
