import { Crayon } from './Crayon';
import { Art, type ArtName } from './Art';
import { C } from './ui';

export type Tab = 'home' | 'shop' | 'collection';

const ITEMS: { key: Tab | 'settings'; label: string; art: ArtName }[] = [
  { key: 'home', label: '일기', art: 'nav-calendar' },
  { key: 'shop', label: '상점', art: 'coin' },
  { key: 'collection', label: '도감', art: 'nav-book' },
  { key: 'settings', label: '설정', art: 'gear' },
];

type Props = { tab: Tab; onChange: (t: Tab) => void; onSettings: () => void };

export function BottomNav({ tab, onChange, onSettings }: Props) {
  return (
    <Crayon as="nav" className="bnav" shape="pill" fill={C.paper} hatch={false} seed={21} aria-label="메뉴">
      {ITEMS.map((it, i) => {
        const on = tab === it.key;
        return (
          <button
            key={it.key}
            className={on ? 'on' : ''}
            onClick={() => (it.key === 'settings' ? onSettings() : onChange(it.key))}
            aria-current={on}
            aria-label={it.label}
          >
            {on && <Crayon as="span" className="bnav-blob" shape="ellipse" fill={C.yellow} stroke="none" seed={30 + i} />}
            <Art name={it.art} size={34} />
            <span>{it.label}</span>
          </button>
        );
      })}
    </Crayon>
  );
}
