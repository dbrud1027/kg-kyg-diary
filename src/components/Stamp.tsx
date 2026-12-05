import { useMemo } from 'react';
import rough from 'roughjs';
import type { StampStyle } from '../data/themes';

const gen = rough.generator();

type Props = { text: string; style: StampStyle; size?: number; rotate?: number; faded?: boolean };

function burstPoints(cx: number, cy: number, r1: number, r2: number, n: number): [number, number][] {
  return Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 === 0 ? r1 : r2;
    const a = (Math.PI * i) / n - Math.PI / 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

const CLOUD =
  'M28 92 C12 92 6 76 16 68 C8 54 22 40 36 46 C38 28 62 20 74 34 C88 26 106 38 100 54 C114 60 112 84 96 88 C92 98 76 100 66 92 C56 100 38 100 28 92 Z';

/** 크레파스로 꾹 찍은 듯한 '노동 확인 도장' (필터 없이 rough.js 벡터 → 이미지 저장 호환) */
export function Stamp({ text, style, size = 96, rotate = -12, faded }: Props) {
  const c = style.color;
  const paths = useMemo(() => {
    const o = { stroke: c, roughness: 1.6, bowing: 1.5, seed: 5 };
    const outer =
      style.shape === 'circle'
        ? gen.circle(60, 60, 104, { ...o, strokeWidth: 4 })
        : style.shape === 'burst'
          ? gen.polygon(burstPoints(60, 60, 56, 47, 16), { ...o, strokeWidth: 3.6 })
          : style.shape === 'rect'
            ? gen.rectangle(8, 20, 104, 80, { ...o, strokeWidth: 4 })
            : gen.path(CLOUD, { ...o, strokeWidth: 3.6 });
    const inner =
      style.shape === 'rect'
        ? gen.rectangle(16, 28, 88, 64, { ...o, strokeWidth: 1.4, seed: 9 })
        : style.shape === 'cloud'
          ? null
          : gen.circle(60, 60, style.shape === 'burst' ? 78 : 86, { ...o, strokeWidth: 1.4, seed: 9 });
    return [outer, inner].flatMap((d) => (d ? gen.toPaths(d) : []));
  }, [c, style.shape]);

  const fontSize = text.length <= 4 ? 22 : text.length <= 6 ? 18 : 15;

  return (
    <svg
      className="stamp"
      width={size}
      height={size}
      viewBox="0 0 120 120"
      style={{ transform: `rotate(${rotate}deg)`, opacity: faded ? 0.25 : 0.92 }}
      aria-label={`도장: ${text}`}
    >
      {paths.map((p, i) => (
        <path key={i} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill="none" strokeLinecap="round" />
      ))}
      <StampIcon icon={style.icon} color={c} />
      <text x="60" y="76" textAnchor="middle" fill={c} fontFamily="Jua, sans-serif" fontSize={fontSize}>
        {text}
      </text>
      {/* 인주가 덜 묻은 얼룩 */}
      <g fill="#fff" opacity="0.6">
        {SPECKS.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} />
        ))}
      </g>
    </svg>
  );
}

const SPECKS: [number, number, number][] = (() => {
  let h = 7;
  const rnd = () => (h = (h * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 40 }, () => [10 + rnd() * 100, 10 + rnd() * 100, 0.5 + rnd() * 1.4] as [number, number, number]);
})();

function StampIcon({ icon, color }: { icon: StampStyle['icon']; color: string }) {
  const p = { stroke: color, strokeWidth: 2.6, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (icon) {
    case 'leaf':
      return (
        <g transform="translate(48 28)">
          <path d="M4 22 C2 10 10 2 22 2 C22 14 14 22 4 22 Z" {...p} />
          <path d="M4 22 L14 12" {...p} />
        </g>
      );
    case 'sword':
      return (
        <g transform="translate(49 26)">
          <path d="M11 2 L11 18 M5 18 H17 M11 18 V24" {...p} />
        </g>
      );
    case 'coin':
      return (
        <g transform="translate(48 28)">
          <circle cx="12" cy="11" r="10" {...p} />
          <path d="M7 7 l2.5 8 l2.5 -6 l2.5 6 l2.5 -8" {...p} strokeWidth={1.8} />
        </g>
      );
    case 'moon':
      return (
        <g transform="translate(48 28)">
          <path d="M16 2 C8 2 3 8 3 13 C3 19 8 23 14 23 C19 23 22 20 23 17 C14 19 9 10 16 2 Z" {...p} />
        </g>
      );
  }
}
