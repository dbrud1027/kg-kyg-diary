import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ElementType, ReactNode } from 'react';
import rough from 'roughjs';

/**
 * 크레파스로 그린 듯한 테두리/채움 레이어.
 * rough.js 로 흔들리는 외곽선 + 사선 빗금(크레파스 결)을 그린다.
 * grain=true 면 SVG 필터로 크레파스 입자감을 더한다(화면 UI 전용).
 * 일기장(이미지 저장 대상) 안에서는 grain=false 로 쓴다 — 필터는 html-to-image 캡처에서 깨질 수 있음.
 */
const gen = rough.generator();

export type CrayonShape = 'rect' | 'pill' | 'ellipse' | 'blob';

type Paths = { d: string; stroke: string; strokeWidth: number; fill?: string; opacity?: number }[];

function roundedRect(x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x + r} Q${x},${y + h} ${x},${y + h - r} V${y + r} Q${x},${y} ${x + r},${y} Z`;
}

/** 채움색보다 살짝 진한 빗금 색 */
function shade(hex: string, amt = -0.16) {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m) return hex;
  const [r, g, b] = m.map((v) => parseInt(v, 16));
  const f = (c: number) => Math.round(Math.max(0, Math.min(255, c + c * amt)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

export interface CrayonOpts {
  shape?: CrayonShape;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  radius?: number;
  roughness?: number;
  /** 빗금(크레파스 결) 표시 */
  hatch?: boolean;
  seed?: number;
}

export function crayonPaths(w: number, h: number, o: CrayonOpts, pad = 4): Paths {
  if (w <= 0 || h <= 0) return [];
  const { shape = 'rect', fill, stroke = '#4b3326', strokeWidth = 2, radius = 16, roughness = 1.3, hatch = true, seed = 7 } = o;
  const x = pad;
  const y = pad;
  const d =
    shape === 'ellipse'
      ? null
      : roundedRect(x, y, w, h, shape === 'pill' ? h / 2 : shape === 'blob' ? Math.min(w, h) / 2.4 : radius);
  const draw = (opts: Parameters<typeof gen.path>[1]) =>
    shape === 'ellipse' ? gen.ellipse(x + w / 2, y + h / 2, w, h, opts) : gen.path(d!, opts);

  const out: Paths = [];
  const push = (drawable: ReturnType<typeof gen.path>, opacity?: number) => {
    for (const p of gen.toPaths(drawable)) {
      out.push({ d: p.d, stroke: p.stroke, strokeWidth: p.strokeWidth, fill: p.fill, opacity });
    }
  };
  if (fill) {
    push(draw({ fill, fillStyle: 'solid', stroke: 'none', roughness: roughness * 0.8, seed }));
    if (hatch) {
      push(
        draw({
          fill: shade(fill),
          fillStyle: 'hachure',
          hachureGap: 4.5,
          hachureAngle: -38,
          fillWeight: 1.5,
          stroke: 'none',
          roughness: 1.6,
          seed: seed + 3,
        }),
        0.55,
      );
    }
  }
  if (stroke !== 'none') {
    push(draw({ stroke, strokeWidth, roughness, bowing: 1.2, seed: seed + 11 }));
  }
  return out;
}

export function CrayonSvg({ w, h, opts, grain = true, pad = 4 }: { w: number; h: number; opts: CrayonOpts; grain?: boolean; pad?: number }) {
  const paths = useMemo(() => crayonPaths(w, h, opts, pad), [w, h, pad, opts.shape, opts.fill, opts.stroke, opts.strokeWidth, opts.radius, opts.roughness, opts.hatch, opts.seed]);
  return (
    <svg
      className="crayon-layer"
      width={w + pad * 2}
      height={h + pad * 2}
      style={{ left: -pad, top: -pad }}
      aria-hidden
      filter={grain ? 'url(#crayon-grain)' : undefined}
    >
      {paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          stroke={p.stroke}
          strokeWidth={p.strokeWidth}
          fill={p.fill ?? 'none'}
          opacity={p.opacity}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

type BoxProps = CrayonOpts & {
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  grain?: boolean;
  [key: string]: unknown;
};

/** 크레파스 테두리/채움이 깔린 박스 (버튼, 카드, 칩 등) */
export function Crayon({
  as: Tag = 'div',
  className = '',
  style,
  children,
  grain = true,
  shape,
  fill,
  stroke,
  strokeWidth,
  radius,
  roughness,
  hatch,
  seed,
  ...rest
}: BoxProps) {
  const [ref, { w, h }] = useSize<HTMLElement>();
  const autoSeed = useMemo(() => seed ?? Math.floor(Math.random() * 1000) + 1, [seed]);
  return (
    <Tag ref={ref} className={`crayon ${className}`} style={style} {...rest}>
      {w > 0 && (
        <CrayonSvg
          w={w}
          h={h}
          grain={grain}
          opts={{ shape, fill, stroke, strokeWidth, radius, roughness, hatch, seed: autoSeed }}
        />
      )}
      {children}
    </Tag>
  );
}

/** 앱 전체에서 한 번만 렌더하는 크레파스 입자 필터 */
export function CrayonDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <filter id="crayon-grain" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" seed="4" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="disp" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 2.0" result="mask" />
          <feComposite in="disp" in2="mask" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}

/** 크레파스로 그은 선 (구분선, 밑줄) */
export function CrayonLine({ width = 200, color = '#4b3326', seed = 3, strokeWidth = 1.8, grain = true }: { width?: number; color?: string; seed?: number; strokeWidth?: number; grain?: boolean }) {
  const paths = useMemo(() => gen.toPaths(gen.line(2, 4, width - 2, 4, { stroke: color, strokeWidth, roughness: 1.4, bowing: 2, seed })), [width, color, seed, strokeWidth]);
  return (
    <svg width={width} height={8} aria-hidden filter={grain ? 'url(#crayon-grain)' : undefined} style={{ display: 'block' }}>
      {paths.map((p, i) => (
        <path key={i} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill="none" strokeLinecap="round" />
      ))}
    </svg>
  );
}
