import type { DiaryEntry } from '../types';
import { Stamp } from '../components/Stamp';
import { Crayon } from '../components/Crayon';
import { Art } from '../components/Art';
import { C, CrayonProgress } from '../components/ui';
import { LABOR_OPTIONS, MOOD_OPTIONS } from '../data/questions';
import { LABOR_STAMP, MOOD_STICKERS } from '../data/themes';
import { rankOf, totalWage, won } from '../lib/rewards';

export function CollectionScreen({ entries }: { entries: DiaryEntry[] }) {
  const r = rankOf(entries);
  const tally = (keys: string[]) => keys.reduce<Record<string, number>>((a, k) => ((a[k] = (a[k] ?? 0) + 1), a), {});
  const laborCount = tally(entries.map((e) => e.answers.labor));
  const moodCount = tally(entries.map((e) => e.answers.mood));
  const topRewards = Object.entries(tally(entries.flatMap((e) => e.answers.rewards)))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="screen dex">
      <h1 className="page-title">노동 도감</h1>

      <Crayon className="rank-card" fill={C.yellow} radius={24} seed={31}>
        <Art name="medal" size={60} />
        <div className="rank-info">
          <b>{r.rank.name}</b>
          <CrayonProgress value={r.progress} />
          <small>
            {r.next ? `다음 승급까지 ${r.toNext}점` : '최고 랭크!'} · {won(totalWage(entries))}
          </small>
        </div>
      </Crayon>

      <section>
        <h2>도장</h2>
        <div className="stamp-grid">
          {LABOR_OPTIONS.map((o) => {
            const n = laborCount[o.value] ?? 0;
            return (
              <div key={o.value} className="stamp-cell">
                <Stamp text={n ? o.defaultStamp : '?'} style={LABOR_STAMP[o.value]} size={70} rotate={-8} faded={!n} />
                <span>{n ? `×${n}` : o.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2>스티커</h2>
        <div className="sticker-rows">
          {MOOD_OPTIONS.map((m) => {
            const n = moodCount[m.value] ?? 0;
            return (
              <div key={m.value} className={`sticker-row ${n ? '' : 'locked'}`}>
                <Art name={`mood-${m.value}`} size={36} />
                <div className="sticker-set">
                  {MOOD_STICKERS[m.value].map((k) => (
                    <Art key={k} name={k} size={30} />
                  ))}
                </div>
                <span className="cnt">{n ? `×${n}` : ''}</span>
              </div>
            );
          })}
        </div>
      </section>

      {topRewards.length > 0 && (
        <section>
          <h2>자주 준 보상</h2>
          <div className="chip-row">
            {topRewards.map(([k, n], i) => (
              <Crayon key={k} as="span" shape="pill" className="chip" fill={i === 0 ? C.pink : C.paper} hatch={i === 0} strokeWidth={1.5} seed={90 + i}>
                {k} <small>{n}</small>
              </Crayon>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
