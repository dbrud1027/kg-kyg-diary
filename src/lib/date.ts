const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const pad = (n: number) => String(n).padStart(2, '0');

export const toDateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayKey = () => toDateKey(new Date());

export const fromDateKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const weekdayOf = (key: string) => WEEKDAYS[fromDateKey(key).getDay()];

export const formatKoreanDate = (key: string) => {
  const d = fromDateKey(key);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
};

export const formatShortDate = (key: string) => {
  const d = fromDateKey(key);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
};

export const addDays = (key: string, n: number) => {
  const d = fromDateKey(key);
  d.setDate(d.getDate() + n);
  return toDateKey(d);
};

export const WEEKDAY_LABELS = WEEKDAYS;

/** 날짜 문자열로부터 안정적인 의사난수(0~1)를 만든다 — 스티커 배치 등을 날짜마다 고정 */
export function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const greetingByTime = () => {
  const h = new Date().getHours();
  if (h < 6) return '아직 안 잤어…?';
  if (h < 12) return '오늘도 풀 뽑으러 가자';
  if (h < 18) return '오후도 힘내자, 우라!';
  return '오늘도 살아남았다';
};
