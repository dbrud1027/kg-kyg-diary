import { useEffect, useMemo, useRef, useState } from 'react';
import rough from 'roughjs';
import type { CharacterId } from '../types';
import { CHARACTERS } from '../data/characters';
import { C, CButton } from './ui';

/** 릴 창 한 칸 높이(px) — 아래 WIN.h 와 같아야 한다 */
const FACE_H = 86;
const IDS = CHARACTERS.map((c) => c.id);
/** 릴이 멈추는 시간 (왼쪽부터 차례로) */
const STOP_MS = [1300, 1800, 2300];

/* ---- 기계 도면 (viewBox 340×400, 화면에서도 1:1 px) ---- */
const BROWN = '#6b4226';
const WOOD = '#8b5a3c';
const CREAM = '#fde9a8';
/** 릴 창 3개 */
const WIN = { y: 122, w: 64, h: FACE_H, xs: [62, 138, 214] };
const BTN_XS = [118, 170, 222];
/** 레버 받침(회전축) */
const PIVOT = { x: 309, y: 214 };

type Props = {
  value: CharacterId | null;
  onResult: (id: CharacterId) => void;
  onNext: () => void;
};

type P = { d: string; stroke: string; strokeWidth: number; fill?: string; opacity?: number };
const gen = rough.generator();
const toP = (d: ReturnType<typeof gen.path>, opacity?: number): P[] =>
  gen.toPaths(d).map((p) => ({ d: p.d, stroke: p.stroke, strokeWidth: p.strokeWidth, fill: p.fill, opacity }));

/** 크레파스 느낌으로 채우고 테두리를 두른 도형 */
function crayon(path: string, fill: string, seed: number, sw = 3, hatch = true): P[] {
  const out = toP(gen.path(path, { fill, fillStyle: 'solid', stroke: 'none', roughness: 0.9, seed }));
  if (hatch)
    out.push(
      ...toP(
        gen.path(path, { fill: 'rgba(120,80,40,0.16)', fillStyle: 'hachure', hachureGap: 5, hachureAngle: -38, fillWeight: 1.4, stroke: 'none', roughness: 1.5, seed: seed + 3 }),
      ),
    );
  out.push(...toP(gen.path(path, { stroke: BROWN, strokeWidth: sw, roughness: 1.1, bowing: 1, seed: seed + 9 })));
  return out;
}

const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x + r} Q${x},${y + h} ${x},${y + h - r} V${y + r} Q${x},${y} ${x + r},${y} Z`;
const circle = (cx: number, cy: number, r: number) => `M${cx - r},${cy} A${r},${r} 0 1,0 ${cx + r},${cy} A${r},${r} 0 1,0 ${cx - r},${cy} Z`;

/** 위쪽 구름 간판 */
const CLOUD =
  'M76,96 A26,26 0 0,1 60,54 A34,34 0 0,1 114,26 A36,36 0 0,1 180,16 A34,34 0 0,1 238,36 A28,28 0 0,1 268,80 A18,18 0 0,1 250,98 Z';

function Paths({ list }: { list: P[] }) {
  return (
    <>
      {list.map((p, i) => (
        <path key={i} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill={p.fill ?? 'none'} opacity={p.opacity} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </>
  );
}

function Face({ id }: { id: CharacterId }) {
  return (
    <span className="reel-face">
      <img src={`/images/face-${id}.png`} alt="" draggable={false} />
    </span>
  );
}

/**
 * 장난감 슬롯머신 — 레버를 당기거나 [뽑기!]를 누르면 세 릴이 돌다가 차례로 멈추고,
 * 셋 다 같은 친구에 멈추면 그 친구가 오늘 일기의 주인공이 된다.
 */
export function SlotMachine({ value, onResult, onNext }: Props) {
  const [strips, setStrips] = useState<CharacterId[][]>(() => (value ? [[value], [value], [value]] : [['shiro'], ['hachi'], ['usa']]));
  const [offsets, setOffsets] = useState([0, 0, 0]);
  const [animate, setAnimate] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [pulled, setPulled] = useState(false);
  const [stopped, setStopped] = useState<number>(value ? 3 : 0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  /** 움직이지 않는 몸체는 한 번만 그린다 */
  const body = useMemo(
    () => ({
      cloud: crayon(CLOUD, '#fffdf6', 3, 3, false),
      base: crayon(rr(16, 352, 308, 30, 12), WOOD, 5),
      feet: [...crayon(rr(34, 378, 34, 14, 6), WOOD, 6, 2.5, false), ...crayon(rr(272, 378, 34, 14, 6), WOOD, 7, 2.5, false)],
      mount: crayon(rr(294, PIVOT.y - 22, 22, 44, 7), WOOD, 8, 2.5),
      shell: crayon(rr(32, 92, 262, 266, 30), CREAM, 11, 3.4),
      frame: crayon(rr(50, 110, 226, 110, 16), WOOD, 13, 3),
      plate: crayon(rr(238, 274, 36, 46, 8), '#f6d77e', 15, 2.4, false),
      slit: crayon(rr(253, 282, 6, 30, 3), BROWN, 16, 1.5, false),
      mouth: crayon(rr(104, 300, 116, 36, 12), '#5a3720', 17, 2.8, false),
      lip: crayon('M92,330 H232 Q236,330 234,336 L226,352 H98 L90,336 Q88,330 92,330 Z', CREAM, 18, 2.8),
      buttons: BTN_XS.map((x, i) => crayon(circle(x, 252, 14), WOOD, 20 + i, 2.6, false)),
      stick: toP(gen.line(PIVOT.x, PIVOT.y, PIVOT.x, 86, { stroke: BROWN, strokeWidth: 6, roughness: 0.6, seed: 30 })),
      ball: crayon(circle(PIVOT.x, 76, 16), '#f6a2b5', 31, 3),
    }),
    [],
  );

  const spin = () => {
    if (spinning) return;
    setPulled(true);
    timers.current.push(window.setTimeout(() => setPulled(false), 480));
    const target = IDS[Math.floor(Math.random() * IDS.length)];
    // 지금 보이는 얼굴에서 시작해 여러 바퀴 돈 뒤 target 에서 멈추는 띠
    const next = strips.map((strip, r) => {
      const start = strip[strip.length - 1];
      const len = 14 + r * 5;
      const s0 = IDS.indexOf(start);
      return [...Array.from({ length: len }, (_, i) => IDS[(s0 + i) % IDS.length]), target];
    });
    setSpinning(true);
    setStopped(0);
    setAnimate(false);
    setStrips(next);
    setOffsets([0, 0, 0]);
    // 다음 프레임에 이동을 시작해야 transition 이 걸린다
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setAnimate(true);
        setOffsets(next.map((s) => -(s.length - 1) * FACE_H));
      }),
    );
    STOP_MS.forEach((ms, r) => {
      timers.current.push(
        window.setTimeout(() => {
          setStopped(r + 1);
          if (r === STOP_MS.length - 1) {
            setSpinning(false);
            onResult(target);
          }
        }, ms),
      );
    });
  };

  const done = stopped === 3 && !spinning && value;
  const winner = CHARACTERS.find((c) => c.id === value);

  return (
    <div className="slot">
      <div className={`slot-machine ${done ? 'win' : ''} ${spinning ? 'spinning' : ''}`}>
        <svg className="slot-art" viewBox="0 0 340 400" width={340} height={400} aria-hidden filter="url(#crayon-grain)">
          <Paths list={body.feet} />
          <Paths list={body.base} />
          <Paths list={body.mount} />
          <Paths list={body.shell} />
          <Paths list={body.frame} />
          {/* 릴 창 바탕 */}
          {WIN.xs.map((x) => (
            <rect key={x} x={x} y={WIN.y} width={WIN.w} height={WIN.h} rx={9} fill="#fffdf6" />
          ))}
          {/* 꼬마 전구 */}
          {[78, 124, 170, 216, 262].map((x, i) => (
            <circle key={x} className="bulb" cx={x} cy={101} r={4.2} style={{ animationDelay: `${i * 0.14}s` }} />
          ))}
          {/* 멈춤 버튼 — 릴이 멈출 때마다 하나씩 불이 들어온다 */}
          {body.buttons.map((b, i) => (
            <g key={i} className={`slot-btn ${stopped > i && (spinning || done) ? 'lit' : ''}`}>
              <Paths list={b} />
              <ellipse cx={BTN_XS[i] - 4} cy={247} rx={4} ry={2.6} fill="#fff" opacity={0.55} />
            </g>
          ))}
          {/* 코인 투입구 */}
          <Paths list={body.plate} />
          <Paths list={body.slit} />
          <text x={256} y={334} textAnchor="middle" className="slot-coin-label">
            COIN
          </text>
          {/* 배출구 */}
          <Paths list={body.mouth} />
          <Paths list={body.lip} />
          {/* 구름 간판 */}
          <Paths list={body.cloud} />
          <text x={164} y={70} textAnchor="middle" className="slot-sign">
            {done && winner ? `${winner.name}!` : '오늘의 주인공'}
          </text>
          <path d="M70,40 l3,7 7,1 -5,5 1,7 -6,-3 -6,3 1,-7 -5,-5 7,-1z" fill="#f7cf63" stroke={BROWN} strokeWidth={1.4} strokeLinejoin="round" />
          <path d="M252,38 l2.4,5.5 6,.8 -4.4,4 1,6 -5,-2.8 -5,2.8 1,-6 -4.4,-4 6,-.8z" fill="#f6a2b5" stroke={BROWN} strokeWidth={1.3} strokeLinejoin="round" />
          {/* 레버 */}
          <g className={`slot-lever ${pulled ? 'pulled' : ''}`} style={{ transformOrigin: `${PIVOT.x}px ${PIVOT.y}px` }}>
            <Paths list={body.stick} />
            <Paths list={body.ball} />
            <ellipse cx={PIVOT.x - 5} cy={70} rx={5} ry={3.4} fill="#fff" opacity={0.7} />
          </g>
        </svg>

        {/* 돌아가는 릴 */}
        {strips.map((strip, r) => (
          <div key={r} className={`reel ${stopped > r ? 'stopped' : ''}`} style={{ left: WIN.xs[r], top: WIN.y, width: WIN.w, height: WIN.h }}>
            <div
              className="reel-strip"
              style={{
                transform: `translateY(${offsets[r]}px)`,
                transition: animate ? `transform ${STOP_MS[r]}ms cubic-bezier(0.15, 0.75, 0.25, 1.02)` : 'none',
              }}
            >
              {strip.map((id, i) => (
                <Face key={i} id={id} />
              ))}
            </div>
          </div>
        ))}

        <button className="slot-lever-hit" onClick={spin} disabled={spinning} aria-label="레버 당기기" />
      </div>

      <p className={`slot-result ${done ? 'show' : ''}`} aria-live="polite">
        {done && winner ? (
          <>
            오늘의 주인공은 <b>{winner.name}</b>!
          </>
        ) : spinning ? (
          '두근두근…'
        ) : (
          '레버를 당기거나 뽑기를 눌러요'
        )}
      </p>

      <div className="slot-actions">
        {done ? (
          <CButton color={C.pink} className="cta" onClick={onNext} seed={79}>
            이 친구로 일기 쓰기
          </CButton>
        ) : (
          <CButton color={C.yellow} className="cta" onClick={spin} disabled={spinning} seed={80}>
            {spinning ? '돌아가는 중…' : '뽑기!'}
          </CButton>
        )}
      </div>
    </div>
  );
}
