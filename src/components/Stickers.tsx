import type { CSSProperties, ReactElement } from 'react';
import type { StickerKind } from '../data/themes';

const L = '#4a3426'; // 손그림 외곽선
const sw = 2.6;

type Props = { kind: StickerKind; size?: number; style?: CSSProperties; className?: string };

/** 손그림 느낌의 데코 스티커 (흰 테두리 다이컷은 CSS .sticker 로 처리) */
export function Sticker({ kind, size = 48, style, className }: Props) {
  return (
    <svg
      className={`sticker ${className ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      style={style}
      aria-hidden
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {SHAPES[kind]}
    </svg>
  );
}

const blush = (x: number, y: number) => <ellipse cx={x} cy={y} rx="3.6" ry="2.2" fill="#f7b3bd" />;

const SHAPES: Record<StickerKind, ReactElement> = {
  star: (
    <g>
      <path
        d="M32 6 L39.5 22.5 L57 24.5 L44 36.5 L47.5 54 L32 45.3 L16.5 54 L20 36.5 L7 24.5 L24.5 22.5 Z"
        fill="#ffe08a"
        stroke={L}
        strokeWidth={sw}
      />
      <circle cx="26.5" cy="31" r="1.8" fill={L} />
      <circle cx="37.5" cy="31" r="1.8" fill={L} />
      {blush(22.5, 36)}
      {blush(41.5, 36)}
      <path d="M29.5 36 q2.5 2.4 5 0" fill="none" stroke={L} strokeWidth="2" />
    </g>
  ),
  sparkle: (
    <g>
      <path d="M32 6 C34 24 40 30 58 32 C40 34 34 40 32 58 C30 40 24 34 6 32 C24 30 30 24 32 6 Z" fill="#fff3b0" stroke={L} strokeWidth={sw} />
      <path d="M50 8 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" fill="#ffd1dc" stroke={L} strokeWidth="1.8" />
    </g>
  ),
  onigiri: (
    <g>
      <path d="M32 8 C42 8 58 36 56 48 C55 55 46 57 32 57 C18 57 9 55 8 48 C6 36 22 8 32 8 Z" fill="#fff" stroke={L} strokeWidth={sw} />
      <path d="M17 41 H47 V57 H17 Z" fill="#3e5a4a" stroke={L} strokeWidth={sw} />
      <circle cx="26" cy="30" r="1.8" fill={L} />
      <circle cx="38" cy="30" r="1.8" fill={L} />
      {blush(22, 35)}
      {blush(42, 35)}
    </g>
  ),
  flexArm: (
    <g>
      <path
        d="M10 50 C10 38 16 32 24 30 L28 18 C29 12 37 11 39 17 L41 24 C49 22 56 28 55 37 C54 47 46 54 34 54 L14 55 C11 55 10 53 10 50 Z"
        fill="#fff"
        stroke={L}
        strokeWidth={sw}
      />
      <path d="M30 36 C34 32 42 32 45 37" fill="none" stroke={L} strokeWidth="2" />
      <path d="M49 10 l4 -4 M54 15 l5 -1 M45 7 l0 -5" stroke="#f29c6b" strokeWidth="2.4" />
    </g>
  ),
  heart: (
    <g>
      <path
        d="M32 55 C22 47 7 37 7 23 C7 14 14 8 21.5 8 C26.5 8 30 11 32 15 C34 11 37.5 8 42.5 8 C50 8 57 14 57 23 C57 37 42 47 32 55 Z"
        fill="#ffb3c1"
        stroke={L}
        strokeWidth={sw}
      />
      <path d="M17 18 q3 -4 7 -3" fill="none" stroke="#fff" strokeWidth="3" />
    </g>
  ),
  flower: (
    <g>
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx="32" cy="17" rx="9" ry="11" fill="#ffd0dc" stroke={L} strokeWidth={sw} transform={`rotate(${r} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="9" fill="#ffe08a" stroke={L} strokeWidth={sw} />
      <circle cx="29" cy="31" r="1.4" fill={L} />
      <circle cx="35" cy="31" r="1.4" fill={L} />
    </g>
  ),
  pudding: (
    <g>
      <path d="M14 52 L19 22 C20 16 44 16 45 22 L50 52 Z" fill="#ffe2a0" stroke={L} strokeWidth={sw} />
      <path d="M19 22 C20 16 44 16 45 22 C44 28 20 28 19 22 Z" fill="#9b5a2e" stroke={L} strokeWidth={sw} />
      <path d="M10 52 H54 C54 57 10 57 10 52 Z" fill="#fff" stroke={L} strokeWidth={sw} />
      <circle cx="26" cy="38" r="1.8" fill={L} />
      <circle cx="38" cy="38" r="1.8" fill={L} />
      {blush(22, 43)}
      {blush(42, 43)}
      <circle cx="32" cy="12" r="4" fill="#e8546a" stroke={L} strokeWidth="2" />
    </g>
  ),
  clover: (
    <g>
      {[0, 90, 180, 270].map((r) => (
        <circle key={r} cx="32" cy="19" r="10" fill="#b8e0a6" stroke={L} strokeWidth={sw} transform={`rotate(${r} 32 32)`} />
      ))}
      <path d="M32 40 q4 10 12 16" fill="none" stroke={L} strokeWidth={sw} />
    </g>
  ),
  raindrop: (
    <g>
      <path d="M32 6 C38 18 50 30 50 41 C50 51 42 58 32 58 C22 58 14 51 14 41 C14 30 26 18 32 6 Z" fill="#bfe0f5" stroke={L} strokeWidth={sw} />
      <circle cx="26" cy="40" r="1.8" fill={L} />
      <circle cx="38" cy="40" r="1.8" fill={L} />
      <path d="M28.5 47 q3.5 -2.8 7 0" fill="none" stroke={L} strokeWidth="2" />
      <path d="M21 30 q2 -5 5 -8" fill="none" stroke="#fff" strokeWidth="3" />
    </g>
  ),
  umbrella: (
    <g>
      <path d="M6 32 C8 16 20 8 32 8 C44 8 56 16 58 32 C54 28 48 28 45 32 C42 28 36 28 32 32 C28 28 22 28 19 32 C16 28 10 28 6 32 Z" fill="#a9cdf0" stroke={L} strokeWidth={sw} />
      <path d="M32 32 V52 C32 58 24 58 24 52" fill="none" stroke={L} strokeWidth={sw} />
      <path d="M32 8 V4" stroke={L} strokeWidth={sw} />
    </g>
  ),
  bandage: (
    <g transform="rotate(-30 32 32)">
      <rect x="6" y="22" width="52" height="20" rx="10" fill="#f6d2b0" stroke={L} strokeWidth={sw} />
      <rect x="22" y="22" width="20" height="20" fill="#fbe6d2" stroke={L} strokeWidth="2" />
      {[26, 32, 38].map((x) => (
        <g key={x}>
          <circle cx={x} cy="28" r="1" fill="#c79a74" />
          <circle cx={x} cy="36" r="1" fill="#c79a74" />
        </g>
      ))}
    </g>
  ),
  tissue: (
    <g>
      <rect x="8" y="30" width="48" height="26" rx="4" fill="#f3e5f5" stroke={L} strokeWidth={sw} />
      <path d="M22 30 C20 20 28 12 32 8 C36 14 44 18 42 30" fill="#fff" stroke={L} strokeWidth={sw} />
      <path d="M20 42 q12 6 24 0" fill="none" stroke="#c9a9d6" strokeWidth="2" />
    </g>
  ),
  spiral: (
    <g>
      <path
        d="M32 32 m0 -2 a2 2 0 1 1 -2 2 a5 5 0 0 1 5 -5 a8 8 0 0 1 8 8 a11 11 0 0 1 -11 11 a14 14 0 0 1 -14 -14 a17 17 0 0 1 17 -17 a20 20 0 0 1 20 20"
        fill="none"
        stroke="#8e8aa8"
        strokeWidth="3.2"
      />
    </g>
  ),
  cloud: (
    <g>
      <path
        d="M16 48 C8 48 5 40 10 35 C8 26 18 21 24 25 C26 16 40 14 44 23 C52 21 59 28 55 36 C60 41 56 48 49 48 Z"
        fill="#eceaf2"
        stroke={L}
        strokeWidth={sw}
      />
      <path d="M26 37 h4 M36 37 h4" stroke={L} strokeWidth="2.2" />
    </g>
  ),
  soul: (
    <g>
      <path
        d="M32 8 C44 8 50 18 50 28 C50 40 44 46 40 52 C38 56 34 50 32 54 C30 50 26 56 24 52 C20 46 14 40 14 28 C14 18 20 8 32 8 Z"
        fill="#f4f3ff"
        stroke={L}
        strokeWidth={sw}
        opacity="0.95"
      />
      <circle cx="26" cy="27" r="1.8" fill={L} />
      <circle cx="38" cy="27" r="1.8" fill={L} />
      <ellipse cx="32" cy="35" rx="2.4" ry="3" fill="none" stroke={L} strokeWidth="2" />
      {blush(22, 32)}
      {blush(42, 32)}
    </g>
  ),
  teacup: (
    <g>
      <path d="M12 28 H46 V40 C46 50 39 56 29 56 C19 56 12 50 12 40 Z" fill="#fff" stroke={L} strokeWidth={sw} />
      <path d="M46 32 C55 32 55 44 46 44" fill="none" stroke={L} strokeWidth={sw} />
      <path d="M22 22 q-3 -5 0 -10 M30 22 q-3 -5 0 -10 M38 22 q-3 -5 0 -10" fill="none" stroke="#b9b2a6" strokeWidth="2.2" />
      <path d="M14 32 H44" stroke="#c7a37a" strokeWidth="4" />
    </g>
  ),
};
