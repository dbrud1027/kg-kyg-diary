import { useEffect, useRef, useState } from 'react';
import type { CharacterId } from '../types';
import { CHARACTERS } from '../data/characters';
import { Crayon } from './Crayon';
import { C, CButton } from './ui';

/** 릴 한 칸 높이(px) — CSS .reel 높이와 같아야 한다 */
const FACE_H = 92;
const IDS = CHARACTERS.map((c) => c.id);
/** 릴이 멈추는 시간 (왼쪽부터 차례로) */
const STOP_MS = [1300, 1800, 2300];

type Props = {
  value: CharacterId | null;
  onResult: (id: CharacterId) => void;
  onNext: () => void;
};

function Face({ id }: { id: CharacterId }) {
  return (
    <span className="reel-face">
      <img src={`/images/char-${id}.png`} alt="" draggable={false} />
    </span>
  );
}

/**
 * 같은 그림 3개를 맞추는 슬롯 머신.
 * [뽑기]를 누르면 세 릴이 돌다가 차례로 멈추고, 셋 다 같은 친구에 멈추면 그 친구가 오늘 일기의 주인공이 된다.
 */
export function SlotMachine({ value, onResult, onNext }: Props) {
  const [strips, setStrips] = useState<CharacterId[][]>(() => (value ? [[value], [value], [value]] : [['shiro'], ['hachi'], ['usa']]));
  const [offsets, setOffsets] = useState([0, 0, 0]);
  const [animate, setAnimate] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [stopped, setStopped] = useState<number>(value ? 3 : 0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const spin = () => {
    if (spinning) return;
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
      <Crayon className={`slot-box ${done ? 'win' : ''}`} fill={C.pink} radius={28} seed={77}>
        <div className="slot-lights" aria-hidden>
          {Array.from({ length: 7 }, (_, i) => (
            <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />
          ))}
        </div>
        <Crayon className="slot-window" fill="#fffdf6" hatch={false} radius={18} seed={78}>
          {strips.map((strip, r) => (
            <div key={r} className={`reel ${stopped > r ? 'stopped' : ''}`}>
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
        </Crayon>
      </Crayon>

      <p className={`slot-result ${done ? 'show' : ''}`} aria-live="polite">
        {done && winner ? (
          <>
            오늘의 주인공은 <b>{winner.name}</b>!
          </>
        ) : spinning ? (
          '두근두근…'
        ) : (
          '뽑기를 눌러 오늘의 주인공을 정해요'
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
