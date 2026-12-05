import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Crayon } from './Crayon';
import { Art, type ArtName } from './Art';
import type { DiaryEntry } from '../types';
import { seeded } from '../lib/date';

export const C = {
  ink: '#4b3326',
  paper: '#fffdf8',
  pink: '#f9c5d1',
  yellow: '#fde49b',
  green: '#cfe8bd',
  blue: '#cde3f4',
};

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { color?: string; hatch?: boolean; seed?: number; children: ReactNode };

/** 크레파스 알약 버튼 */
export function CButton({ color = C.paper, hatch, seed, className = '', children, ...rest }: BtnProps) {
  return (
    <Crayon as="button" shape="pill" fill={color} hatch={hatch ?? color !== C.paper} seed={seed} className={`cbtn ${className}`} {...rest}>
      {children}
    </Crayon>
  );
}

/** 동그란 크레파스 아이콘 버튼 + 아래 라벨 */
export function IconAction({ art, label, color = C.paper, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { art: ArtName; label: string; color?: string }) {
  return (
    <button className="icon-action" {...rest}>
      <Crayon as="span" shape="ellipse" fill={color} className="icon-action-ball">
        <Art name={art} size={38} />
      </Crayon>
      <span>{label}</span>
    </button>
  );
}

/** 작은 동그라미 버튼 (뒤로/닫기/화살표) */
export function RoundButton({ children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <Crayon as="button" shape="ellipse" fill={C.paper} hatch={false} className="round-btn" {...rest}>
      {children}
    </Crayon>
  );
}

/** 크레파스 진행 막대 */
export function CrayonProgress({ value, color = C.green }: { value: number; color?: string }) {
  return (
    <Crayon className="c-progress" shape="pill" stroke={C.ink} strokeWidth={1.8}>
      <Crayon className="c-progress-fill" shape="pill" fill={color} stroke="none" style={{ width: `${Math.max(6, Math.min(100, value * 100))}%` }} />
    </Crayon>
  );
}

/** 폴라로이드 카드 (홈 최근 기록) */
export function Polaroid({ entry, onClick, big }: { entry: DiaryEntry; onClick: () => void; big?: boolean }) {
  const rot = Math.round(seeded(entry.dateKey)() * 8 - 4);
  const img = entry.imageDataUrl ?? entry.imageUrl ?? '/images/hero.png';
  const [, m, d] = entry.dateKey.split('-').map(Number);
  return (
    <button className={`polaroid ${big ? "big" : ""}`} style={{ transform: `rotate(${rot}deg)` }} onClick={onClick} aria-label={entry.analysis.diaryTitle}>
      <Crayon className="polaroid-card" fill={C.paper} hatch={false} radius={6} strokeWidth={1.8}>
        <img src={img} alt="" className={img.endsWith('hero.png') ? 'blend' : ''} />
        <span>{big ? entry.analysis.diaryTitle : `${m}/${d}`}</span>
      </Crayon>
      <i className="polaroid-tape" />
    </button>
  );
}
