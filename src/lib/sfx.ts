/**
 * 효과음 — 오디오 파일 없이 Web Audio 로 그때그때 합성한다.
 * 브라우저 정책상 첫 터치/클릭 이후에만 소리가 난다.
 */
export type Sfx = 'tap' | 'back' | 'boing' | 'coin' | 'nope' | 'lever' | 'tick' | 'stop' | 'win' | 'pop';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;
/** 효과음 크기 (0~1) */
let sfxVol = 0.8;

export const setSfxVolume = (v: number) => {
  sfxVol = Math.max(0, Math.min(1, v));
  if (master && ctx) master.gain.setValueAtTime(sfxVol, ctx.currentTime);
};

/** 모든 효과음이 지나가는 출구 (여기서 크기를 조절) */
function out(a: AudioContext) {
  if (!master) {
    master = a.createGain();
    master.gain.value = sfxVol;
    master.connect(a.destination);
  }
  return master;
}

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
  osc.connect(g).connect(out(a));
  osc.start(t);
  osc.stop(t + o.dur + 0.02);
}

/** 비눗방울 같은 '뿅' — 사인파가 빠르게 미끄러지며 짧게, 위에 반짝이는 배음 한 겹 */
function blip(a: AudioContext, t: number, f0: number, f1: number, dur: number, vol = 0.14) {
  tone(a, t, { f0, f1, dur, vol, attack: 0.004 });
  tone(a, t, { f0: f0 * 2, f1: f1 * 2, dur: dur * 0.7, vol: vol * 0.22, attack: 0.004 });
}

/** 흔들리는 음 (말랑한 '뿌잉', 용수철) */
function wobble(a: AudioContext, t: number, o: { pts: [number, number][]; lfo: [number, number]; depth: [number, number]; dur: number; vol: number }) {
  const osc = a.createOscillator();
  const lfo = a.createOscillator();
  const depth = a.createGain();
  const g = a.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(o.pts[0][1], t);
  for (const [at, f] of o.pts.slice(1)) osc.frequency.exponentialRampToValueAtTime(f, t + at);
  lfo.frequency.setValueAtTime(o.lfo[0], t);
  lfo.frequency.linearRampToValueAtTime(o.lfo[1], t + o.dur);
  depth.gain.setValueAtTime(o.depth[0], t);
  depth.gain.exponentialRampToValueAtTime(o.depth[1], t + o.dur);
  lfo.connect(depth).connect(osc.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  osc.connect(g).connect(out(a));
  osc.start(t);
  lfo.start(t);
  osc.stop(t + o.dur + 0.02);
  lfo.stop(t + o.dur + 0.02);
}

export function play(kind: Sfx) {
  if (!enabled || sfxVol <= 0) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.005;
  const w = 1 + (Math.random() - 0.5) * 0.1; // 매번 살짝 다른 높이

  switch (kind) {
    case 'tap': // 비눗방울 '뿅'
      blip(a, t, 760 * w, 1500 * w, 0.11, 0.13);
      break;
    case 'back': // 내려가는 '뿌잉'
      blip(a, t, 1250 * w, 620 * w, 0.13, 0.12);
      blip(a, t + 0.07, 900 * w, 520 * w, 0.1, 0.06);
      break;
    case 'boing': // 말랑 용수철 '또잉~' + 끝에 작은 '뿅'
      wobble(a, t, { pts: [[0, 330 * w], [0.08, 1050 * w], [0.45, 560 * w]], lfo: [21, 11], depth: [110, 12], dur: 0.48, vol: 0.17 });
      blip(a, t + 0.36, 1400 * w, 2100 * w, 0.08, 0.05);
      break;
    case 'coin': // 반짝반짝 '띠링~'
      [1568, 2093, 2637].forEach((f, i) => tone(a, t + i * 0.06, { f0: f, dur: 0.28, vol: 0.1, attack: 0.003 }));
      tone(a, t + 0.2, { f0: 3136, dur: 0.35, vol: 0.05, attack: 0.003 });
      blip(a, t, 900, 1800, 0.06, 0.05);
      break;
    case 'nope': // 시무룩 '뿌우~'
      wobble(a, t, { pts: [[0, 560], [0.14, 500]], lfo: [9, 7], depth: [14, 6], dur: 0.16, vol: 0.12 });
      wobble(a, t + 0.17, { pts: [[0, 440], [0.22, 340]], lfo: [8, 6], depth: [16, 6], dur: 0.26, vol: 0.12 });
      break;
    case 'lever': // '뽀옹' 하고 당기기
      wobble(a, t, { pts: [[0, 260], [0.1, 820], [0.22, 520]], lfo: [18, 12], depth: [40, 8], dur: 0.24, vol: 0.15 });
      break;
    case 'tick': // 작은 '똑'
      tone(a, t, { f0: 1900 * w, f1: 1300 * w, dur: 0.035, vol: 0.05, attack: 0.002 });
      break;
    case 'pop': // 주인공 등장 '뿅!'
      blip(a, t, 420, 1900, 0.18, 0.17);
      blip(a, t + 0.1, 1600, 2600, 0.1, 0.06);
      break;
    case 'stop': // 릴이 멈추는 '뽁'
      blip(a, t, 620 * w, 1350 * w, 0.07, 0.15);
      break;
    case 'win': // 오르골 '빠라밤~' + 반짝 트릴
      [1047, 1319, 1568, 2093].forEach((f, i) => {
        tone(a, t + i * 0.085, { f0: f, dur: i === 3 ? 0.55 : 0.22, vol: 0.11, attack: 0.003 });
        tone(a, t + i * 0.085, { type: 'triangle', f0: f / 2, dur: 0.2, vol: 0.04 });
      });
      [2637, 3136, 2637, 3136].forEach((f, i) => tone(a, t + 0.42 + i * 0.05, { f0: f, dur: 0.12, vol: 0.04, attack: 0.003 }));
      break;
  }
}

/* ---------- 배경음악 ---------- */
let bgm: HTMLAudioElement | null = null;
let bgmOn = true;
/** 배경음악 크기 (0~1) */
let bgmVol = 0.2;

export const setBgmVolume = (v: number) => {
  bgmVol = Math.max(0, Math.min(1, v));
  if (bgm) bgm.volume = bgmVol;
};
let unlocked = false;

function syncBgm() {
  if (!bgm) return;
  if (bgmOn && unlocked && !document.hidden) void bgm.play().catch(() => {});
  else bgm.pause();
}

export const setBgmEnabled = (on: boolean) => {
  bgmOn = on;
  syncBgm();
};

/**
 * 배경음악(public/audio/bgm.mp3)을 반복 재생한다.
 * 브라우저가 자동 재생을 막으면 첫 터치 때 시작하고, 앱이 뒤로 가면 멈춘다. 파일이 없으면 조용히 넘어간다.
 */
export function installBgm(src = '/audio/bgm.mp3') {
  const el = new Audio(src);
  el.loop = true;
  el.volume = bgmVol;
  el.preload = 'auto';
  el.onerror = () => {
    bgm = null;
  };
  bgm = el;
  const unlock = () => {
    unlocked = true;
    syncBgm();
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
  document.addEventListener('visibilitychange', syncBgm);
  // 자동 재생이 허용된 환경이면 바로 시작
  if (bgmOn)
    el.play()
      .then(() => {
        unlocked = true;
        syncBgm();
      })
      .catch(() => {});
  return () => {
    el.pause();
    bgm = null;
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
    document.removeEventListener('visibilitychange', syncBgm);
  };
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
