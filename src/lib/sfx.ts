/**
 * 효과음 — 오디오 파일 없이 Web Audio 로 그때그때 합성한다.
 * 브라우저 정책상 첫 터치/클릭 이후에만 소리가 난다.
 */
export type Sfx = 'tap' | 'back' | 'boing' | 'coin' | 'nope' | 'lever' | 'tick' | 'stop' | 'win';

let ctx: AudioContext | null = null;
let enabled = true;

export const setSfxEnabled = (on: boolean) => {
  enabled = on;
};

function audio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** 음 하나: 주파수를 f0 → f1 로 미끄러뜨리며 짧게 */
function tone(a: AudioContext, t: number, o: { type?: OscillatorType; f0: number; f1?: number; dur: number; vol?: number; attack?: number }) {
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.f0, t);
  if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur * 0.6);
  const v = o.vol ?? 0.18;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + (o.attack ?? 0.008));
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + o.dur + 0.02);
}

/** 짧은 잡음 (딸깍, 덜컥) */
function noise(a: AudioContext, t: number, dur: number, freq: number, vol = 0.2) {
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = a.createBufferSource();
  src.buffer = buf;
  const bp = a.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq;
  bp.Q.value = 1.2;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(bp).connect(g).connect(a.destination);
  src.start(t);
}

export function play(kind: Sfx) {
  if (!enabled) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.005;
  const wob = 1 + (Math.random() - 0.5) * 0.08; // 매번 살짝 다른 높이

  switch (kind) {
    case 'tap': // 몽글한 '뽁'
      tone(a, t, { type: 'triangle', f0: 520 * wob, f1: 900 * wob, dur: 0.09, vol: 0.16 });
      break;
    case 'back': // 살짝 낮게 내려가는 '뿅'
      tone(a, t, { type: 'triangle', f0: 700 * wob, f1: 380 * wob, dur: 0.1, vol: 0.15 });
      break;
    case 'boing': {
      // 용수철 '또잉~': 높이가 튀어 올랐다 출렁이며 내려온다
      const osc = a.createOscillator();
      const lfo = a.createOscillator();
      const depth = a.createGain();
      const g = a.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190 * wob, t);
      osc.frequency.exponentialRampToValueAtTime(620 * wob, t + 0.09);
      osc.frequency.exponentialRampToValueAtTime(300 * wob, t + 0.55);
      lfo.frequency.setValueAtTime(16, t);
      lfo.frequency.linearRampToValueAtTime(9, t + 0.55);
      depth.gain.setValueAtTime(70, t);
      depth.gain.exponentialRampToValueAtTime(8, t + 0.55);
      lfo.connect(depth).connect(osc.frequency);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      osc.connect(g).connect(a.destination);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + 0.62);
      lfo.stop(t + 0.62);
      break;
    }
    case 'coin': // 맑은 방울 세 개 '찰랑'
      [1175, 1568, 2093].forEach((f, i) => tone(a, t + i * 0.07, { f0: f, dur: 0.32, vol: 0.12 }));
      tone(a, t, { type: 'triangle', f0: 587, dur: 0.18, vol: 0.06 });
      break;
    case 'nope': // 코인 부족 '뿌웅'
      tone(a, t, { type: 'square', f0: 330, f1: 300, dur: 0.12, vol: 0.06 });
      tone(a, t + 0.13, { type: 'square', f0: 247, f1: 220, dur: 0.18, vol: 0.06 });
      break;
    case 'lever': // 레버 '덜컥'
      noise(a, t, 0.08, 500, 0.35);
      tone(a, t, { type: 'triangle', f0: 160, f1: 90, dur: 0.14, vol: 0.2 });
      break;
    case 'tick': // 릴 도는 '딱'
      noise(a, t, 0.025, 2400 * wob, 0.12);
      break;
    case 'stop': // 릴 멈춤 '탁'
      noise(a, t, 0.05, 1200, 0.3);
      tone(a, t, { type: 'triangle', f0: 330, f1: 260, dur: 0.1, vol: 0.14 });
      break;
    case 'win': // 당첨 '빠밤~'
      [523, 659, 784, 1047].forEach((f, i) => tone(a, t + i * 0.09, { type: 'triangle', f0: f, dur: i === 3 ? 0.45 : 0.16, vol: 0.14 }));
      break;
  }
}

/**
 * 앱 전체 버튼에 효과음 달기 — 버튼/역할 버튼을 누르면 '뽁'.
 * 요소에 data-sfx="boing|coin|..." 를 달면 그 소리를, "none" 이면 소리 없음.
 */
export function installClickSfx() {
  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element | null)?.closest?.('[data-sfx], button, [role="button"], a[href]');
    if (!el || (el as HTMLButtonElement).disabled) return;
    const label = el.getAttribute('aria-label') ?? '';
    const kind = (el.getAttribute('data-sfx') ?? (/^(뒤로|닫기)$/.test(label) ? 'back' : 'tap')) as Sfx | 'none';
    if (kind !== 'none') play(kind);
  };
  document.addEventListener('click', onClick, true);
  return () => document.removeEventListener('click', onClick, true);
}
