import { useEffect, useRef, useState } from 'react';
import type React from 'react';
import type { DiaryEntry } from '../types';
import {
  MAX_STICKERS,
  SHOP_ITEMS,
  SHOP_TABS,
  decorOf,
  isOn,
  previewOf,
  samePreview,
  tryOn,
  type Preview,
  type ShopItem,
  type ShopKind,
  type ShopState,
} from '../lib/shop';
import { Crayon } from '../components/Crayon';
import { Art, DecoSticker } from '../components/Art';
import { C, RoundButton } from '../components/ui';
import { HomeScreen } from './HomeScreen';

type Props = {
  entries: DiaryEntry[];
  selected: string;
  shop: ShopState;
  balance: number;
  onCheckout: (p: Preview) => void;
};

function Swatch({ item }: { item: ShopItem }) {
  if (item.kind === 'sticker') return <DecoSticker value={item.value} size={46} />;
  if (item.kind === 'paper') return <span className={`swatch paper-bg paper-${item.value}`} />;
  return (
    <Crayon as="span" className="swatch" fill={item.value} hatch={false} radius={10} strokeWidth={1.6} seed={item.price + item.name.length}>
      <span className="swatch-cal" />
    </Crayon>
  );
}

const noop = () => {};

/** 가로 목록: 터치 스와이프 · 마우스 끌기 · 휠로 모두 넘길 수 있게 */
function useDragScroll(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, x: 0, left: 0, moved: false });
  const [dragging, setDragging] = useState(false);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollLeft = 0;
    const check = () => setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
    check();
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener('scroll', check, { passive: true });
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('scroll', check);
      el.removeEventListener('wheel', wheel);
    };
  }, [dep]);

  const bind = {
    ref,
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse') return; // 터치는 브라우저 기본 스크롤
      drag.current = { down: true, x: e.clientX, left: ref.current!.scrollLeft, moved: false };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const d = drag.current;
      if (!d.down) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 5) {
        d.moved = true;
        setDragging(true);
      }
      if (d.moved) ref.current!.scrollLeft = d.left - dx;
    },
    onPointerUp: () => {
      drag.current.down = false;
      setDragging(false);
    },
    onPointerLeave: () => {
      drag.current.down = false;
      setDragging(false);
    },
    /** 끌다가 놓을 때 아이템이 눌리지 않게 */
    onClickCapture: (e: React.MouseEvent) => {
      if (drag.current.moved) {
        e.stopPropagation();
        drag.current.moved = false;
      }
    },
  };
  return { bind, className: `${dragging ? 'dragging' : ''} ${atEnd ? 'at-end' : ''}` };
}

/**
 * 코인 상점 — 위에는 메인과 같은 자리의 달력이 미리보기로, 아래에는 판매 목록이 뜬다.
 * 아이템을 누르면 달력에 먼저 입혀 보고, [구매하기]를 눌러야 실제로 산다.
 */
export function ShopScreen({ entries, selected, shop, balance, onCheckout }: Props) {
  const [kind, setKind] = useState<ShopKind>('calendar');
  const [preview, setPreview] = useState<Preview>(() => previewOf(shop));
  const items = SHOP_ITEMS.filter((i) => i.kind === kind);
  const row = useDragScroll(kind);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [sheetBottom, setSheetBottom] = useState<number | null>(null);

  /** 판매 목록을 달력 아래쪽과 하단 메뉴 사이의 한가운데에 둔다 (달력이 다 올라간 뒤 잰다) */
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const place = () => {
      const cal = wrap.querySelector('.cal-card');
      const sheet = wrap.querySelector<HTMLElement>('.shop-sheet');
      const nav = document.querySelector('.bnav');
      if (!cal || !sheet || !nav) return;
      const k = wrap.getBoundingClientRect().height / wrap.offsetHeight || 1; // 화면 배율
      const calBottom = cal.getBoundingClientRect().bottom;
      const navTop = nav.getBoundingClientRect().top;
      const h = sheet.getBoundingClientRect().height;
      const top = calBottom + (navTop - calBottom - h) / 2;
      const wrapBottom = wrap.getBoundingClientRect().bottom;
      setSheetBottom(Math.round((wrapBottom - (top + h)) / k));
    };
    const t = window.setTimeout(place, 420);
    window.addEventListener('resize', place);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', place);
    };
  }, [kind]);

  const changed = !samePreview(shop, preview);
  const owns = (id: string) => shop.owned.includes(id);

  /** 미리보기에서 아직 안 산 것은 빼고(extra 는 지금 사는 것) 실제로 달력에 적용할 꾸미기 */
  const committed = (p: Preview, extra?: ShopItem): Preview => {
    const keep = (id: string) => owns(id) || id === extra?.id;
    return {
      calendar: keep(p.calendar) ? p.calendar : shop.calendar,
      paper: keep(p.paper) ? p.paper : shop.paper,
      stickers: p.stickers.filter(keep),
    };
  };

  /** 아이템 누르기: 달력에 입혀 보고, 이미 가진 것이면 바로 적용 */
  const tap = (item: ShopItem) => {
    const next = tryOn(preview, item);
    setPreview(next);
    if (owns(item.id)) {
      const c = committed(next);
      if (!samePreview(shop, c)) onCheckout(c);
    }
  };

  /** 가격표 자리의 [구매] — 그 아이템만 사서 적용 */
  const buyOne = (item: ShopItem) => onCheckout(committed(preview, item));

  return (
    <div className="shop-wrap" ref={wrapRef}>
      <HomeScreen
        entries={entries}
        selected={selected}
        balance={balance}
        decor={decorOf(preview)}
        intro="done"
        preview
        onSelect={noop}
        onWrite={noop}
        onView={noop}
        onShop={noop}
      />

      <Crayon className="shop-sheet" fill={C.paper} hatch={false} radius={26} seed={51} style={sheetBottom !== null ? { bottom: sheetBottom } : undefined}>
        <div className="shop-sheet-head">
          <div className="shop-tabs">
            {SHOP_TABS.map((t, i) => (
              <Crayon
                key={`${t.kind}-${kind === t.kind}`}
                as="button"
                shape="pill"
                className="chip"
                fill={kind === t.kind ? C.pink : C.paper}
                hatch={kind === t.kind}
                strokeWidth={1.6}
                seed={130 + i}
                onClick={() => setKind(t.kind)}
              >
                {t.label}
              </Crayon>
            ))}
          </div>
          <div className="shop-head-right">
            {kind === 'sticker' && <small className="shop-hint">{MAX_STICKERS}개까지</small>}
            <RoundButton className="round-btn shop-reset" onClick={() => setPreview(previewOf(shop))} disabled={!changed} aria-label="되돌리기" title="되돌리기">
              <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9 14 4 9l5-5" />
                <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
              </svg>
            </RoundButton>
          </div>
        </div>

        <div className={`shop-row ${row.className}`} {...row.bind}>
          {items.map((item, i) => {
            const owned = owns(item.id);
            const on = isOn(preview, item);
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                className={`shop-item ${on ? 'on' : ''}`}
                onClick={() => tap(item)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
                  e.preventDefault();
                  tap(item);
                }}
                aria-pressed={on}
                aria-label={item.name}
              >
                <Crayon as="span" className="shop-item-card" fill={on ? '#fff3c4' : '#fffdf8'} hatch={false} radius={16} strokeWidth={on ? 2.6 : 1.8} seed={140 + i}>
                  <span className="shop-swatch">
                    <Swatch item={item} />
                  </span>
                  {item.value.startsWith('/') && item.name.includes(' ') ? (
                    <b className="two">
                      {item.name.split(' ')[0]}
                      <small>{item.name.split(' ').slice(1).join(' ')}</small>
                    </b>
                  ) : (
                    <b>{item.name}</b>
                  )}
                  {owned ? (
                    <span className="shop-tag owned">보유</span>
                  ) : on ? (
                    <Crayon
                      key={`buy-${item.price > balance}`}
                      as="button"
                      shape="pill"
                      className={`shop-tag shop-buy-tag ${item.price > balance ? 'poor' : ''}`}
                      data-sfx={item.price > balance ? 'nope' : 'coin'}
                      fill={item.price > balance ? '#eee6dc' : C.pink}
                      strokeWidth={1.5}
                      seed={160 + i}
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation();
                        buyOne(item);
                      }}
                      aria-label={`${item.name} ${item.price.toLocaleString('ko-KR')}코인에 구매`}
                    >
                      구매
                    </Crayon>
                  ) : (
                    <span className="shop-tag">
                      <Art name="coin" size={14} />
                      {item.price.toLocaleString('ko-KR')}
                    </span>
                  )}
                </Crayon>
              </div>
            );
          })}
        </div>

      </Crayon>
    </div>
  );
}
