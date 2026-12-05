import type { DiaryEntry } from '../types';
import { totalWage } from './rewards';

/**
 * 코인 상점 — 모은 노동 보수로 메인(달력) 화면을 꾸민다.
 * 구매·장착 상태는 이 기기(localStorage)에 저장한다.
 */
export type ShopKind = 'calendar' | 'paper' | 'sticker';

export interface ShopItem {
  id: string;
  kind: ShopKind;
  name: string;
  price: number;
  /** calendar: 달력 색, paper: 배경 클래스, sticker: 그림 이름 또는 이미지 경로 */
  value: string;
}

export const SHOP_TABS: { kind: ShopKind; label: string }[] = [
  { kind: 'calendar', label: '달력 색' },
  { kind: 'paper', label: '배경' },
  { kind: 'sticker', label: '스티커' },
];

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'cal-cream', kind: 'calendar', name: '크림', price: 0, value: '#fffaf0' },
  { id: 'cal-pink', kind: 'calendar', name: '딸기 우유', price: 800, value: '#ffe1e8' },
  { id: 'cal-lemon', kind: 'calendar', name: '레몬', price: 800, value: '#fff1bd' },
  { id: 'cal-mint', kind: 'calendar', name: '민트', price: 800, value: '#dcf2e2' },
  { id: 'cal-sky', kind: 'calendar', name: '하늘', price: 800, value: '#ddebfa' },
  { id: 'cal-lavender', kind: 'calendar', name: '라벤더', price: 1200, value: '#ebe2fb' },

  { id: 'paper-plain', kind: 'paper', name: '기본 종이', price: 0, value: 'plain' },
  { id: 'paper-grid', kind: 'paper', name: '모눈', price: 1000, value: 'grid' },
  { id: 'paper-dots', kind: 'paper', name: '땡땡이', price: 1000, value: 'dots' },
  { id: 'paper-stripe', kind: 'paper', name: '줄무늬', price: 1200, value: 'stripe' },
  { id: 'paper-gingham', kind: 'paper', name: '깅엄 체크', price: 1500, value: 'gingham' },
  { id: 'paper-hearts', kind: 'paper', name: '하트', price: 1500, value: 'hearts' },

  { id: 'st-star', kind: 'sticker', name: '별', price: 500, value: 'st-star' },
  { id: 'st-flower', kind: 'sticker', name: '꽃', price: 500, value: 'st-flower' },
  { id: 'st-heart', kind: 'sticker', name: '하트', price: 500, value: 'st-heart' },
  { id: 'st-onigiri', kind: 'sticker', name: '주먹밥', price: 700, value: 'st-onigiri' },
  { id: 'st-pudding', kind: 'sticker', name: '푸딩', price: 700, value: 'st-pudding' },
  { id: 'st-teacup', kind: 'sticker', name: '찻잔', price: 700, value: 'st-teacup' },
  { id: 'st-umbrella', kind: 'sticker', name: '우산', price: 700, value: 'st-umbrella' },
  { id: 'st-rainbow', kind: 'sticker', name: '무지개', price: 900, value: 'weather-rainbow' },
  { id: 'st-sunny', kind: 'sticker', name: '해님', price: 900, value: 'weather-sunny' },
  { id: 'st-shiro-1', kind: 'sticker', name: '신난 치이카와', price: 1500, value: '/images/stickers/shiro-1.png' },
  { id: 'st-shiro-2', kind: 'sticker', name: '안녕 치이카와', price: 1500, value: '/images/stickers/shiro-2.png' },
  { id: 'st-shiro-3', kind: 'sticker', name: '울먹 치이카와', price: 1500, value: '/images/stickers/shiro-3.png' },
  { id: 'st-hachi-1', kind: 'sticker', name: '뒤뚱 하치와레', price: 1500, value: '/images/stickers/hachi-1.png' },
  { id: 'st-hachi-2', kind: 'sticker', name: '야아 하치와레', price: 1500, value: '/images/stickers/hachi-2.png' },
  { id: 'st-hachi-3', kind: 'sticker', name: '반짝 하치와레', price: 1500, value: '/images/stickers/hachi-3.png' },
  { id: 'st-usa-1', kind: 'sticker', name: '총총 우사기', price: 1500, value: '/images/stickers/usa-1.png' },
  { id: 'st-usa-2', kind: 'sticker', name: '꿀벌 우사기', price: 1500, value: '/images/stickers/usa-2.png' },
  { id: 'st-usa-3', kind: 'sticker', name: '엎드린 우사기', price: 1500, value: '/images/stickers/usa-3.png' },
];

/** 달력에 동시에 붙일 수 있는 스티커 수 */
export const MAX_STICKERS = 3;

export interface ShopState {
  spent: number;
  owned: string[];
  calendar: string;
  paper: string;
  stickers: string[];
}

const KEY = 'labor-diary:shop';
const FREE = SHOP_ITEMS.filter((i) => i.price === 0).map((i) => i.id);
const DEFAULT: ShopState = { spent: 0, owned: FREE, calendar: 'cal-cream', paper: 'paper-plain', stickers: [] };

export function loadShop(): ShopState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT };
    const s = { ...DEFAULT, ...JSON.parse(raw) } as ShopState;
    return { ...s, owned: [...new Set([...FREE, ...s.owned])] };
  } catch {
    return { ...DEFAULT };
  }
}

export const saveShop = (s: ShopState) => localStorage.setItem(KEY, JSON.stringify(s));

export const itemOf = (id: string) => SHOP_ITEMS.find((i) => i.id === id);

/** 보유 코인 = 지금까지 받은 노동 보수 − 상점에서 쓴 코인 */
export const balanceOf = (entries: DiaryEntry[], shop: ShopState) => Math.max(0, totalWage(entries) - shop.spent);

export const isEquipped = (s: ShopState, item: ShopItem) =>
  item.kind === 'calendar' ? s.calendar === item.id : item.kind === 'paper' ? s.paper === item.id : s.stickers.includes(item.id);

/** 장착(스티커는 켜기/끄기, 최대 MAX_STICKERS개 — 넘치면 가장 먼저 붙인 것을 뗀다) */
export function equip(s: ShopState, item: ShopItem): ShopState {
  if (item.kind === 'calendar') return { ...s, calendar: item.id };
  if (item.kind === 'paper') return { ...s, paper: item.id };
  if (s.stickers.includes(item.id)) return { ...s, stickers: s.stickers.filter((x) => x !== item.id) };
  return { ...s, stickers: [...s.stickers, item.id].slice(-MAX_STICKERS) };
}

export const buy = (s: ShopState, item: ShopItem): ShopState =>
  equip({ ...s, spent: s.spent + item.price, owned: [...s.owned, item.id] }, item);

/** 메인 화면에 적용할 꾸미기 값 */
export function decorOf(s: Preview) {
  return {
    calendarColor: itemOf(s.calendar)?.value ?? '#fffaf0',
    paper: itemOf(s.paper)?.value ?? 'plain',
    stickers: s.stickers.map((id) => itemOf(id)?.value).filter(Boolean) as string[],
  };
}

/** 상점 미리보기 — 아직 사지 않은 꾸미기를 달력에 먼저 입혀 본다 */
export type Preview = Pick<ShopState, 'calendar' | 'paper' | 'stickers'>;

export const previewOf = (s: ShopState): Preview => ({ calendar: s.calendar, paper: s.paper, stickers: [...s.stickers] });

/** 미리보기에서 눌러 보기 (스티커는 켜기/끄기) */
export function tryOn(p: Preview, item: ShopItem): Preview {
  if (item.kind === 'calendar') return { ...p, calendar: item.id };
  if (item.kind === 'paper') return { ...p, paper: item.id };
  if (p.stickers.includes(item.id)) return { ...p, stickers: p.stickers.filter((x) => x !== item.id) };
  return { ...p, stickers: [...p.stickers, item.id].slice(-MAX_STICKERS) };
}

export const isOn = (p: Preview, item: ShopItem) =>
  item.kind === 'calendar' ? p.calendar === item.id : item.kind === 'paper' ? p.paper === item.id : p.stickers.includes(item.id);

/** 미리보기에 입힌 것 중 아직 안 산 것 */
export const unownedIn = (s: ShopState, p: Preview) =>
  [p.calendar, p.paper, ...p.stickers].filter((id) => !s.owned.includes(id)).map((id) => itemOf(id)!).filter(Boolean);

export const samePreview = (s: ShopState, p: Preview) =>
  s.calendar === p.calendar && s.paper === p.paper && s.stickers.join() === p.stickers.join();

/** 미리보기 그대로 사고 적용한다 */
export function checkout(s: ShopState, p: Preview): ShopState {
  const items = unownedIn(s, p);
  return {
    ...s,
    spent: s.spent + items.reduce((n, i) => n + i.price, 0),
    owned: [...s.owned, ...items.map((i) => i.id)],
    ...p,
  };
}
