import type { AppSettings } from '../types';

const KEY = 'labor-diary:settings';

export const DEFAULT_SETTINGS: AppSettings = {
  imageQuality: 'medium',
  sound: true,
  bgm: true,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    // 예전 버전에 남아 있던 키·모델·캐릭터 설정은 정리한다 (캐릭터는 이제 일기마다 고름)
    const { imageQuality, sound, bgm } = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } as AppSettings;
    const clean = { imageQuality, sound: sound !== false, bgm: bgm !== false };
    localStorage.setItem(KEY, JSON.stringify(clean));
    return clean;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: AppSettings) {
  localStorage.setItem(KEY, JSON.stringify(s));
}
