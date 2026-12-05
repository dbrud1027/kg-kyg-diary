import { useMemo, useState } from 'react';
import { MAX_PER_DAY, type DiaryEntry } from '../types';
import { fromDateKey, toDateKey, todayKey, weekdayOf, WEEKDAY_LABELS } from '../lib/date';
import { rankOf, totalWage, won } from '../lib/rewards';
import { Crayon } from '../components/Crayon';
import { Art } from '../components/Art';
import { C, CButton, RoundButton } from '../components/ui';

type Props = {
  entries: DiaryEntry[];
  selected: string;
  onSelect: (dateKey: string) => void;
  onWrite: () => void;
  onView: () => void;
  onCollection: () => void;
};

export function HomeScreen({ entries, selected, onSelect, onWrite, onView, onCollection }: Props) {
  const tk = todayKey();
  const sel = fromDateKey(selected);
  const [ym, setYm] = useState({ y: sel.getFullYear(), m: sel.getMonth() });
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

  return (
    <div className="screen home">
      <div className="home-top">
        <Crayon as="button" shape="pill" fill={C.yellow} className="chip-btn" onClick={onCollection} aria-label="누적 노동 보수">
          <Art name="coin" size={26} />
          <b>{won(totalWage(entries))}</b>
        </Crayon>
        <Crayon as="button" shape="pill" fill={C.paper} hatch={false} className="chip-btn" onClick={onCollection} aria-label={r.rank.name}>
          <Art name="medal" size={26} />
          <b>{r.rank.badge}</b>
        </Crayon>
      </div>

      <Crayon className="cal-card" fill={C.paper} hatch={false} radius={22} seed={9}>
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
                className={`cal-day ${list ? 'has' : ''} ${future ? 'future' : ''} ${key === tk ? 'today' : ''}`}
                disabled={future}
                onClick={() => onSelect(key)}
                aria-pressed={key === selected}
                aria-label={`${day}일${list ? ` 일기 ${list.length}개` : ''}`}
              >
                {key === selected && <Crayon as="span" className="sel-ring" shape="ellipse" fill="#fde49b" stroke="#ee8fa6" strokeWidth={2.2} seed={day} />}
                <span className="d-num">{day}</span>
                {last && <Art name={`mood-${last.answers.mood}`} size={32} className="d-mood" />}
                {list && list.length > 1 && <span className="d-count">{list.length}</span>}
              </button>
            );
          })}
        </div>
      </Crayon>

      <div className="sel-info">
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
        <CButton color={C.pink} className="cta" onClick={onWrite} disabled={full} seed={4}>
          <Art name="pencil" size={30} />
          {full ? '다 썼어요' : '일기 쓰기'}
        </CButton>
        <CButton color={C.yellow} className="cta" onClick={onView} disabled={entries.length === 0} seed={6}>
          <Art name="nav-book" size={30} />
          일기 보기
        </CButton>
      </div>
    </div>
  );
}
