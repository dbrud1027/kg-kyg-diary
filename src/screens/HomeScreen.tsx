import { useMemo, useState, type CSSProperties } from 'react';
import { MAX_PER_DAY, type DiaryEntry } from '../types';
import { fromDateKey, toDateKey, todayKey, weekdayOf, WEEKDAY_LABELS } from '../lib/date';
import { rankOf, won } from '../lib/rewards';
import { Crayon } from '../components/Crayon';
import { Art, DecoSticker } from '../components/Art';
import { C, CButton, RoundButton } from '../components/ui';
import { TALK_NAMES, pickTalk } from '../data/talk';

export type Decor = { calendarColor: string; paper: string; stickers: string[] };
/** 첫 진입 연출: wait(로딩 화면 아래에서 숨김) → play(뿅뿅 등장) → done */
export type Intro = 'wait' | 'play' | 'done';

type Props = {
  entries: DiaryEntry[];
  balance: number;
  decor: Decor;
  intro: Intro;
  selected: string;
  onSelect: (dateKey: string) => void;
  onWrite: () => void;
  onView: () => void;
  onShop: () => void;
  /** 상점 미리보기용: 달력만 보여 주고 누를 수 없게 */
  preview?: boolean;
};

/** 상점 스티커를 붙이는 자리 (달력 카드 네 모서리: 좌상 → 우상 → 좌하 → 우하) */
const STICKER_SLOTS: CSSProperties[] = [
  { left: -16, top: -24, transform: 'rotate(-14deg)' },
  { right: -16, top: -24, transform: 'rotate(12deg)' },
  { left: -8, bottom: -16, transform: 'rotate(8deg)' },
  { right: -8, bottom: -16, transform: 'rotate(-9deg)' },
];

export function HomeScreen({ entries, balance, decor, intro, selected, onSelect, onWrite, onView, onShop, preview }: Props) {
  const tk = todayKey();
  const sel = fromDateKey(selected);
  const [ym, setYm] = useState({ y: sel.getFullYear(), m: sel.getMonth() });
  const [tip, setTip] = useState(false);
  /** 들어올 때마다 친구 한 명이 한마디 */
  const [talk] = useState(pickTalk);
  const r = rankOf(entries);

  /** 날짜별 일기 목록 (작성 순) */
  const byDay = useMemo(() => {
    const m = new Map<string, DiaryEntry[]>();
    for (const e of entries) m.set(e.dateKey, [...(m.get(e.dateKey) ?? []), e]);
    return m;
  }, [entries]);

  const first = new Date(ym.y, ym.m, 1);
  const daysInMonth = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: first.getDay() }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => toDateKey(new Date(ym.y, ym.m, i + 1))),
  ];
  const now = new Date();
  const atCurrentMonth = ym.y === now.getFullYear() && ym.m === now.getMonth();

  const move = (d: number) =>
    setYm(({ y, m }) => {
      const n = new Date(y, m + d, 1);
      return { y: n.getFullYear(), m: n.getMonth() };
    });

  const count = byDay.get(selected)?.length ?? 0;
  const full = count >= MAX_PER_DAY;
  const tipText = r.next ? `${r.next.name}까지 ${r.toNext}점 남았어요` : '최고 등급이에요!';
  /** 등장 순서 (CSS 지연 시간) */
  const pop = (i: number) => ({ '--pop': i } as CSSProperties);

  return (
    <div className={`screen home paper-bg paper-${decor.paper} intro-${intro} ${preview ? 'preview' : ''}`} inert={preview || undefined}>
      <div className="home-top">
        <span
          className={`rank-wrap ${tip ? 'show' : ''}`}
          style={pop(0)}
          onMouseEnter={() => setTip(true)}
          onMouseLeave={() => setTip(false)}
        >
          <Crayon
            as="button"
            shape="pill"
            fill={C.paper}
            hatch={false}
            className="chip-btn pop"
            onClick={() => setTip((v) => !v)}
            aria-label={`${r.rank.name} · ${tipText}`}
          >
            <Art name="medal" size={26} />
            <b>{r.rank.badge}</b>
          </Crayon>
          <span className="rank-tip" role="tooltip">
            <b>{r.rank.name}</b>
            {tipText}
          </span>
        </span>
        <Crayon as="button" shape="pill" fill={C.yellow} className="chip-btn coin-chip pop" style={pop(1)} onClick={onShop} aria-label={`보유 코인 ${won(balance)} · 상점`}>
          <Art name="coin" size={26} />
          <b>{won(balance)}</b>
        </Crayon>
      </div>

      <div className="home-main">
        <div className="cal-wrap pop" style={pop(2)}>
          {!preview && (
            <div className={`friend-talk talk-${talk.who}`} role="status">
              <Crayon as="span" className="talk-bubble" fill="#fffdf8" hatch={false} radius={16} strokeWidth={2} seed={77}>
                <b className="talk-name">{TALK_NAMES[talk.who]}</b>
                {talk.text}
              </Crayon>
              <svg className="talk-tail" viewBox="0 0 20 14" aria-hidden>
                <path d="M1,0 Q8,6 6,13 Q12,6 19,0" fill="#fffdf8" stroke="#6b4226" strokeWidth="2" strokeLinejoin="round" />
              </svg>
            </div>
          )}
          <img className="cal-friends" src="/images/group-friends.png" alt="" aria-hidden draggable={false} />
          <Crayon className={`cal-card ${cells.length > 35 ? 'six' : ''}`} fill={decor.calendarColor} hatch={false} radius={22} seed={9}>
            <div className="cal-head">
              <RoundButton onClick={() => move(-1)} aria-label="이전 달">
                ‹
              </RoundButton>
              <h1>
                {ym.y !== now.getFullYear() && <small>{ym.y}년 </small>}
                {ym.m + 1}월
              </h1>
              <RoundButton onClick={() => move(1)} aria-label="다음 달" disabled={atCurrentMonth}>
                ›
              </RoundButton>
            </div>
            <div className="cal-grid">
              {WEEKDAY_LABELS.map((w, i) => (
                <div key={w} className={`cal-wd ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}`}>
                  {w}
                </div>
              ))}
              {cells.map((key, i) => {
                if (!key) return <div key={`e${i}`} />;
                const list = byDay.get(key);
                const last = list?.[list.length - 1];
                const day = Number(key.slice(-2));
                const future = key > tk;
                return (
                  <button
                    key={key}
                    className={`cal-day day-pop ${list ? 'has' : ''} ${future ? 'future' : ''} ${key === tk ? 'today' : ''}`}
                    style={{ '--d': i } as CSSProperties}
                    disabled={future}
                    onClick={() => onSelect(key)}
                    aria-pressed={key === selected}
                    aria-label={`${day}일${list ? ` 일기 ${list.length}개` : ''}`}
                  >
                    {key === selected && <Crayon as="span" className="sel-ring" shape="ellipse" fill="#fde49b" stroke="#ee8fa6" strokeWidth={2.2} seed={day} />}
                    <span className="d-num">{day}</span>
                    {last && <Art name={`mood-${last.answers.mood}`} size={30} className="d-mood" />}
                    {list && list.length > 1 && <span className="d-count">{list.length}</span>}
                  </button>
                );
              })}
            </div>
          </Crayon>
          {decor.stickers.map((s, i) => (
            <span key={s} className="cal-sticker" style={STICKER_SLOTS[i]}>
              <DecoSticker value={s} size={s.startsWith('/') ? 58 : 50} />
            </span>
          ))}
        </div>

        <div className="sel-info pop" style={pop(3)}>
          <span className="sel-date">
            {sel.getMonth() + 1}월 {sel.getDate()}일 <small>{weekdayOf(selected)}요일</small>
          </span>
          <span className="sel-count" aria-label={`일기 ${count}/${MAX_PER_DAY}`}>
            {Array.from({ length: MAX_PER_DAY }, (_, i) => (
              <i key={i} className={i < count ? 'on' : ''} />
            ))}
          </span>
        </div>

        <div className="home-actions">
          <span className="pop" style={pop(4)}>
            <CButton color={C.pink} className="cta" onClick={onWrite} disabled={full} seed={4}>
              <Art name="pencil" size={30} />
              {full ? '3개 다 썼어요' : '일기 쓰기'}
            </CButton>
          </span>
          <span className="pop" style={pop(5)}>
            <CButton color={C.yellow} className="cta" onClick={onView} disabled={entries.length === 0} seed={6}>
              <Art name="nav-book" size={28} />
              일기 보기
            </CButton>
          </span>
        </div>
      </div>
    </div>
  );
}
