import type { CharacterId } from '../types';

/**
 * 달력 화면에 들어올 때 친구들이 한마디씩 하는 대사 (한 줄).
 * 원작 대사를 옮긴 것이 아니라, 각 친구 성격에 맞춰 새로 쓴 문장이다.
 */
export const TALK_LINES: { who: CharacterId; text: string }[] = [
  { who: 'shiro', text: '오늘도… 조금씩 해 볼게…!' },
  { who: 'shiro', text: '무서웠지만… 해냈어…!' },
  { who: 'shiro', text: '작은 일도 해낸 거지… 그치?' },
  { who: 'shiro', text: '울먹… 그래도 일기는 쓸 거야' },
  { who: 'shiro', text: '오늘 하루도 수고했어…!' },
  { who: 'hachi', text: '괜찮아, 오늘도 잘했어!' },
  { who: 'hachi', text: '같이 하면 금방 끝날 거야~' },
  { who: 'hachi', text: '맛있는 거 먹고 힘내자!' },
  { who: 'hachi', text: '오늘 있었던 일, 들려줘!' },
  { who: 'hachi', text: '내일은 분명 더 좋은 날이야~' },
  { who: 'usa', text: '하아앗!! 일기 쓰자!!' },
  { who: 'usa', text: '토벌 가자아아!!' },
  { who: 'usa', text: '푸딩!! 보상은 푸딩!!' },
  { who: 'usa', text: '야아아—!! 오늘도 했다!!' },
  { who: 'usa', text: '후하!! 코인 모으자!!' },
];

export const TALK_NAMES: Record<CharacterId, string> = { shiro: '치이카와', hachi: '하치와레', usa: '우사기' };

let last = -1;
/** 화면에 들어올 때마다 하나 뽑기 (방금 나온 대사는 연속으로 안 나오게) */
export function pickTalk() {
  let i = Math.floor(Math.random() * TALK_LINES.length);
  if (i === last) i = (i + 1 + Math.floor(Math.random() * (TALK_LINES.length - 1))) % TALK_LINES.length;
  last = i;
  return TALK_LINES[i];
}
