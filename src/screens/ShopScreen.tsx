import { useState } from 'react';
import { MAX_STICKERS, SHOP_ITEMS, SHOP_TABS, isEquipped, type ShopItem, type ShopKind, type ShopState } from '../lib/shop';
import { won } from '../lib/rewards';
import { Crayon } from '../components/Crayon';
import { Art, type ArtName } from '../components/Art';
import { C } from '../components/ui';

type Props = {
  shop: ShopState;
  balance: number;
  onBuy: (item: ShopItem) => void;
  onEquip: (item: ShopItem) => void;
};

function Swatch({ item }: { item: ShopItem }) {
  if (item.kind === 'sticker') return <Art name={item.value as ArtName} size={54} />;
  if (item.kind === 'paper') return <span className={`swatch paper-bg paper-${item.value}`} />;
  return (
    <Crayon as="span" className="swatch" fill={item.value} hatch={false} radius={12} strokeWidth={1.6} seed={item.price + item.name.length}>
      <span className="swatch-cal" />
    </Crayon>
  );
}

/** 코인으로 메인(달력) 화면 꾸미기를 사고 적용하는 상점 */
export function ShopScreen({ shop, balance, onBuy, onEquip }: Props) {
  const [kind, setKind] = useState<ShopKind>('calendar');
  const items = SHOP_ITEMS.filter((i) => i.kind === kind);

  return (
    <div className="screen shop">
      <div className="shop-head">
        <h1 className="page-title">상점</h1>
        <Crayon as="span" shape="pill" fill={C.yellow} className="chip-btn" seed={41}>
          <Art name="coin" size={26} />
          <b>{won(balance)}</b>
        </Crayon>
      </div>
      <p className="shop-desc">모은 코인으로 달력 화면을 꾸며요{kind === 'sticker' ? ` · 스티커는 ${MAX_STICKERS}개까지` : ''}</p>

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

      <div className="shop-grid" key={kind}>
        {items.map((item, i) => {
          const owned = shop.owned.includes(item.id);
          const on = owned && isEquipped(shop, item);
          const poor = !owned && balance < item.price;
          return (
            <Crayon key={`${item.id}-${on}`} className={`shop-item ${on ? 'on' : ''}`} fill={on ? '#fff3c4' : C.paper} hatch={false} radius={18} seed={140 + i}>
              <div className="shop-swatch">
                <Swatch item={item} />
              </div>
              <b>{item.name}</b>
              {owned ? (
                <button className={`shop-btn ${on ? 'on' : ''}`} onClick={() => onEquip(item)} disabled={on && item.kind !== 'sticker'}>
                  {on ? (item.kind === 'sticker' ? '떼기' : '사용 중') : item.kind === 'sticker' ? '붙이기' : '적용'}
                </button>
              ) : (
                <button className="shop-btn buy" onClick={() => onBuy(item)} disabled={poor}>
                  <Art name="coin" size={16} />
                  {item.price.toLocaleString('ko-KR')}
                </button>
              )}
            </Crayon>
          );
        })}
      </div>
    </div>
  );
}
