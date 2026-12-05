import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { DiaryEntry } from '../types';
import { LABOR_STAMP, MOOD_INK, MOOD_STICKERS, THEMES } from '../data/themes';
import { characterOf } from '../data/characters';
import { laborOf } from '../data/questions';
import { fromDateKey, seeded, weekdayOf } from '../lib/date';
import { Stamp } from './Stamp';
import { Art } from './Art';
import { CrayonSvg } from './Crayon';

type Props = { entry: DiaryEntry; drawing?: boolean };

function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [s, setS] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const up = () => setS((p) => (p.w === el.offsetWidth && p.h === el.offsetHeight ? p : { w: el.offsetWidth, h: el.offsetHeight }));
    up();
    const ro = new ResizeObserver(up);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, s] as const;
}

/**
 * 답변(Q1·Q3)과 AI 분석 결과에 따라 바뀌는 그림일기 한 페이지.
 * 이미지로 저장되므로 SVG 필터를 쓰지 않는다 (크레파스 선은 rough.js 벡터).
 */
export function DiaryPage({ entry, drawing }: Props) {
  const { analysis, answers } = entry;
  const theme = THEMES[analysis.themeCode] ?? THEMES.cream_grid;
  const ink = MOOD_INK[answers.mood] ?? theme.ink;
  const ch = characterOf(entry.characterId);
  const image = entry.imageDataUrl ?? entry.imageUrl;
  const d = fromDateKey(entry.dateKey);

  const [pageRef, page] = useBox<HTMLDivElement>();
  const [picRef, pic] = useBox<HTMLDivElement>();

  const seed = useMemo(() => Math.floor(seeded(entry.dateKey)() * 900) + 1, [entry.dateKey]);
  const deco = useMemo(() => {
    const rnd = seeded(entry.dateKey + answers.mood);
    const slots: CSSProperties[] = [
      { left: -14, top: '17%' },
      { right: -14, top: '50%' },
      { left: 8, bottom: -18 },
    ];
    return MOOD_STICKERS[answers.mood].map((name, i) => ({
      name,
      size: 52 + Math.round(rnd() * 12),
      style: { ...slots[i], transform: `rotate(${Math.round(rnd() * 36 - 18)}deg)` } as CSSProperties,
    }));
  }, [entry.dateKey, answers.mood]);

  return (
    <div ref={pageRef} className={`diary theme-${theme.code}`} style={{ '--ink': ink, '--sub-ink': theme.subInk } as CSSProperties}>
      {/* 크레파스 테두리 (바깥 굵게 + 안쪽 가늘게) */}
      {page.w > 0 && (
        <div className="diary-frame-lines" aria-hidden>
          <CrayonSvg w={page.w} h={page.h} grain={false} opts={{ stroke: theme.frame, strokeWidth: 4, radius: 10, roughness: 1.8, seed }} />
          <div style={{ position: 'absolute', inset: 9 }}>
            <CrayonSvg
              w={page.w - 18}
              h={page.h - 18}
              grain={false}
              opts={{ stroke: theme.frame2, strokeWidth: 1.6, radius: 8, roughness: 2.2, seed: seed + 1 }}
            />
          </div>
        </div>
      )}
      <div className="diary-tape tape-left" />
      <div className="diary-tape tape-right" />

      <header className="diary-head">
        <span className="d-date">
          {d.getMonth() + 1}월 {d.getDate()}일 <small>{weekdayOf(entry.dateKey)}요일</small>
        </span>
        <Art name={`weather-${analysis.weatherIcon}`} size={36} className="d-weather" />
      </header>

      <h2 className="d-title">{analysis.diaryTitle}</h2>

      <div className="diary-stamp">
        <Stamp text={analysis.stampText || laborOf(answers.labor).defaultStamp} style={LABOR_STAMP[answers.labor]} rotate={(seed % 26) - 16} />
      </div>

      <div className="d-pic" ref={picRef}>
        {drawing ? (
          <div className="pic-empty">
            <div className="pencil-spin" />
          </div>
        ) : image ? (
          <img src={image} alt={`${ch.name}의 오늘 그림`} crossOrigin={image.startsWith('http') ? 'anonymous' : undefined} />
        ) : entry.source === 'demo' ? (
          <>
            <img src="/images/hero.png" alt="" className="pic-demo" />
            <span className="demo-badge">체험용 그림</span>
          </>
        ) : (
          <div className="pic-empty">
            <Art name="st-raindrop" size={56} />
            <span>그림을 못 그렸어요</span>
          </div>
        )}
        {pic.w > 0 && (
          <div className="pic-frame" aria-hidden>
            <CrayonSvg w={pic.w} h={pic.h} grain={false} opts={{ stroke: ink, strokeWidth: 2.4, radius: 6, roughness: 1.5, seed: seed + 2 }} />
          </div>
        )}
      </div>

      <p className="d-text">{analysis.diarySummary}</p>

      <div className="d-foot">
        <Art name="coin" size={24} />
        <b>+{entry.wage.toLocaleString('ko-KR')}원</b>
      </div>

      {deco.map((s) => (
        <Art key={s.name} name={s.name} size={s.size} className="diary-sticker" style={s.style} />
      ))}
    </div>
  );
}
