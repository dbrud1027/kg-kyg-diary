import { useEffect, useMemo, useRef, useState } from 'react';
import rough from 'roughjs';
import type { CharacterId } from '../types';
import { CHARACTERS } from '../data/characters';
import { C, CButton } from './ui';
import { play } from '../lib/sfx';

/** 릴 띠에서 얼굴 하나가 차지하는 높이(px) — CSS .reel-face 높이와 같아야 한다 */
const FACE_H = 60;
const IDS = CHARACTERS.map((c) => c.id);
/** 주인공이 정해지면 기계 대신 뿅 나타나는 그림 (상점 스티커와 같은 누끼 이미지) */
const REVEAL_IMG: Record<CharacterId, string> = {
  shiro: '/images/stickers/shiro-1.png',
  hachi: '/images/stickers/hachi-3.png',
  usa: '/images/stickers/usa-1.png',
};
/** 마지막 릴이 멈추고 나서 친구가 등장하기까지 */
const REVEAL_MS = 900;
/** 등장 연출(뿅 애니메이션) 길이 — 끝나면 '오늘의 주인공은…' 과 [일기 쓰기] 를 띄운다 */
const POP_MS = 650;
const N = IDS.length;
/** 릴이 멈추는 시간 (왼쪽부터 차례로) */
const STOP_MS = [1300, 1800, 2300];

/* ---- 기계 도면 (viewBox 340×400, 화면에서도 1:1 px) ---- */
const BROWN = '#6b4226';
const WOOD = '#8b5a3c';
const CREAM = '#fde9a8';
/** 릴 창 3개 — 나무 틀(x 50~276, y 110~220) 정가운데. 창이 얼굴보다 커서 위/아래 얼굴이 살짝 보인다 */
const WIN = { y: 117, w: 64, h: 96, xs: [57, 131, 205] };
/** 띠의 j번째 얼굴이 창 가운데 오게 하는 이동값 */
const offsetOf = (j: number) => (WIN.h - FACE_H) / 2 - j * FACE_H;
/** cur 를 가운데(1번)에 두고 위아래로 이웃 얼굴을 붙인 띠. steps 칸 더 돈 뒤 멈출 자리까지 이어진다 */
const stripFrom = (cur: CharacterId, steps = 0) => {
  const c = IDS.indexOf(cur);
  return Array.from({ length: steps + 3 }, (_, j) => IDS[(((c - 1 + j) % N) + N) % N]);
};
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

/** 구름 간판의 얼굴 — 실눈, 콧구멍, 웃는 입, 양옆의 작은 손 */
function CloudFace() {
  const ink = '#2f2219';
  return (
    <g className="cloud-face" fill="none" stroke={ink} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M139,52 L146,49" />
      <path d="M182,48 Q187,48 190,51" />
      <ellipse cx={164} cy={61} rx={3.2} ry={3.6} strokeWidth={2.6} />
      <path d="M148,69 Q164,80 181,68" />
      <g className="cloud-hand l">
        <path d="M95,77 Q90,70 97,66 Q99,61 104,63 Q107,59 111,62 Q116,61 116,66 Q120,70 116,75 Q108,81 95,77 Z" fill="#fffdf6" />
        <path d="M101,66 L102,70 M106,64 L107,68 M111,64 L111,68" strokeWidth={2.2} />
      </g>
      <g className="cloud-hand r">
        <path d="M233,75 Q238,68 231,64 Q229,59 224,61 Q221,57 217,60 Q212,59 212,64 Q208,68 212,73 Q220,79 233,75 Z" fill="#fffdf6" />
        <path d="M227,64 L226,68 M222,62 L221,66 M217,62 L217,66" strokeWidth={2.2} />
      </g>
    </g>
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
  const [strips, setStrips] = useState<CharacterId[][]>(() => (value ? [value, value, value] : IDS).map((id) => stripFrom(id)));
  const [offsets, setOffsets] = useState(() => [1, 1, 1].map(offsetOf));
  const [animate, setAnimate] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [pulled, setPulled] = useState(false);
  const [stopped, setStopped] = useState<number>(value ? 3 : 0);
  /** 기계를 치우고 주인공 그림을 보여 줄지 */
  const [reveal, setReveal] = useState(!!value);
  /** 등장 연출까지 끝났는지 */
  const [ready, setReady] = useState(!!value);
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
      bezels: WIN.xs.map((x, i) => crayon(rr(x - 4, WIN.y - 4, WIN.w + 8, WIN.h + 8, 14), CREAM, 40 + i, 2.4, false)),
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
    // 지금 보이는 얼굴(띠의 끝에서 두 번째)에서 시작해 여러 바퀴 돈 뒤 target 에서 멈추는 띠
    const next = strips.map((strip, r) => {
      const cur = strip[strip.length - 2];
      const steps = N * (5 + r * 2) + ((IDS.indexOf(target) - IDS.indexOf(cur) + N) % N);
      return stripFrom(cur, steps);
    });
    setSpinning(true);
    setStopped(0);
    setAnimate(false);
    setStrips(next);
    setOffsets([1, 1, 1].map(offsetOf));
    // 다음 프레임에 이동을 시작해야 transition 이 걸린다
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setAnimate(true);
        setOffsets(next.map((s) => offsetOf(s.length - 2)));
      }),
    );
    // 도는 동안 '딱딱' — 멈출 때가 가까울수록 느려진다
    const end = STOP_MS[STOP_MS.length - 1];
    for (let at = 60, gap = 55; at < end - 120; at += gap, gap = Math.min(150, gap * 1.06)) {
      timers.current.push(window.setTimeout(() => play('tick'), at));
    }
    STOP_MS.forEach((ms, r) => {
      timers.current.push(
        window.setTimeout(() => {
          setStopped(r + 1);
          play('stop');
          if (r === STOP_MS.length - 1) {
            setSpinning(false);
            onResult(target);
            timers.current.push(window.setTimeout(() => play('win'), 180));
            timers.current.push(
              window.setTimeout(() => {
                setReveal(true);
                play('pop');
              }, REVEAL_MS),
            );
            timers.current.push(window.setTimeout(() => setReady(true), REVEAL_MS + POP_MS));
          }
        }, ms),
      );
    });
  };

  const done = stopped === 3 && !spinning && value;
  /** 결과 문구·버튼은 친구가 다 등장한 다음에 */
  const shown = done && ready;
  const winner = CHARACTERS.find((c) => c.id === value);

  return (
    <div className="slot">
      {reveal && done && winner ? (
        <div className="slot-reveal">
          <img src={REVEAL_IMG[winner.id]} alt={winner.name} draggable={false} />
        </div>
      ) : (
      <div className={`slot-machine ${done ? 'win' : ''} ${spinning ? 'spinning' : ''}`}>
        <svg className="slot-art" viewBox="0 0 340 400" width={340} height={400} aria-hidden filter="url(#crayon-grain)">
          <Paths list={body.feet} />
          <Paths list={body.base} />
          <Paths list={body.mount} />
          <Paths list={body.shell} />
          <Paths list={body.frame} />
          {/* 릴 창 테두리 */}
          {body.bezels.map((b, i) => (
            <Paths key={i} list={b} />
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
          <CloudFace />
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

        <button className="slot-lever-hit" data-sfx="lever" onClick={spin} disabled={spinning} aria-label="레버 당기기" />
      </div>
      )}

      <p className={`slot-result ${shown ? 'show' : ''}`} aria-live="polite">
        {shown && winner ? (
          <>
            오늘의 주인공은 <b>{winner.name}</b>!
          </>
        ) : spinning || done ? (
          '두근두근…'
        ) : (
          '레버를 당기거나 뽑기를 눌러요'
        )}
      </p>

      <div className={`slot-actions ${done && !shown ? 'wait' : ''}`}>
        {shown ? (
          <CButton color={C.pink} className="cta appear" onClick={onNext} seed={79}>
            일기 쓰기
          </CButton>
        ) : (
          <CButton color={C.yellow} className="cta" data-sfx="lever" onClick={spin} disabled={spinning} seed={80}>
            {spinning ? '돌아가는 중…' : '뽑기!'}
          </CButton>
        )}
      </div>
    </div>
  );
}
