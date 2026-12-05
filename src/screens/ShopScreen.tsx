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
  unownedIn,
  type Preview,
  type ShopItem,
  type ShopKind,
  type ShopState,
} from '../lib/shop';
import { Crayon } from '../components/Crayon';
import { Art, DecoSticker } from '../components/Art';
import { C, CButton } from '../components/ui';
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

  const toBuy = unownedIn(shop, preview);
  const cost = toBuy.reduce((n, i) => n + i.price, 0);
  const changed = !samePreview(shop, preview);
  const poor = cost > balance;

  return (
    <div className="shop-wrap">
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

      <Crayon className="shop-sheet" fill={C.paper} hatch={false} radius={26} seed={51}>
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
          {kind === 'sticker' && <small className="shop-hint">{MAX_STICKERS}개까지</small>}
        </div>

        <div className={`shop-row ${row.className}`} {...row.bind}>
          {items.map((item, i) => {
            const owned = shop.owned.includes(item.id);
            const on = isOn(preview, item);
            return (
              <button key={item.id} className={`shop-item ${on ? 'on' : ''}`} onClick={() => setPreview((p) => tryOn(p, item))} aria-pressed={on}>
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
                  ) : (
                    <span className="shop-tag">
                      <Art name="coin" size={14} />
                      {item.price.toLocaleString('ko-KR')}
                    </span>
                  )}
                </Crayon>
              </button>
            );
          })}
        </div>

        <div className="shop-bar">
          <button className="shop-reset" onClick={() => setPreview(previewOf(shop))} disabled={!changed}>
            되돌리기
          </button>
          <CButton color={cost > 0 ? C.yellow : C.pink} className="shop-buy" onClick={() => onCheckout(preview)} disabled={!changed || poor} seed={52}>
            {!changed ? (
              '지금 꾸민 그대로예요'
            ) : cost > 0 ? (
              <>
                <Art name="coin" size={24} />
                {poor ? `코인이 부족해요 (${cost.toLocaleString('ko-KR')})` : `${cost.toLocaleString('ko-KR')} 구매하기`}
              </>
            ) : (
              '적용하기'
            )}
          </CButton>
        </div>
      </Crayon>
    </div>
  );
}
