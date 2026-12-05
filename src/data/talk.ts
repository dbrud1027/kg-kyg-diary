import type { CharacterId } from '../types';

/**
 * 달력 화면에 들어올 때 친구들이 내는 한마디 — 작중 입버릇/감탄사.
 * 치이카와: 「ワ」 계열 감탄사 / 우사기: ヤハ·ウラ·ハァ?·フゥン·プルャ / 하치와레: なんとかなれーッ!
 */
export const TALK_LINES: { who: CharacterId; text: string }[] = [
  { who: 'shiro', text: '와…!' },
  { who: 'shiro', text: '와아~!' },
  { who: 'shiro', text: '왓…!' },
  { who: 'shiro', text: '와아…' },
  { who: 'usa', text: '야하!' },
  { who: 'usa', text: '울라!' },
  { who: 'usa', text: '하아?' },
  { who: 'usa', text: '후우운' },
  { who: 'usa', text: '푸루야!' },
  { who: 'usa', text: '푸르르르르!' },
  { who: 'hachi', text: '어떻게든 되어라—!!' },
  { who: 'hachi', text: '울어 버렸다!!' },
];

export const TALK_NAMES: Record<CharacterId, string> = { shiro: '치이카와', hachi: '하치와레', usa: '우사기' };

const WHO: CharacterId[] = ['shiro', 'hachi', 'usa'];
let last: (typeof TALK_LINES)[number] | null = null;
/** 화면에 들어올 때마다 하나 뽑기 — 세 친구가 고르게 나오고, 방금 나온 대사는 연속으로 안 나오게 */
export function pickTalk() {
  for (;;) {
    const who = WHO[Math.floor(Math.random() * WHO.length)];
    const list = TALK_LINES.filter((l) => l.who === who);
    const line = list[Math.floor(Math.random() * list.length)];
    if (line !== last) return (last = line);
  }
}
