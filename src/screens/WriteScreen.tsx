import { useState } from 'react';
import type { CharacterId, DiaryAnswers, LaborType, MoodType } from '../types';
import { CHARACTERS } from '../data/characters';
import { EVENT_EXAMPLES, LABOR_OPTIONS, MOOD_OPTIONS, REWARD_TAGS } from '../data/questions';
import { Crayon } from '../components/Crayon';
import { Art } from '../components/Art';
import { C, CButton, RoundButton } from '../components/ui';

type Props = {
  dateKey: string;
  initial?: DiaryAnswers;
  initialCharacter?: CharacterId;
  onCancel: () => void;
  onSubmit: (a: DiaryAnswers, characterId: CharacterId) => void;
};

const MAX_EVENT = 80;
const MAX_REWARDS = 3;

const TITLES = ['오늘의 캐릭터는…', '오늘의 노동은?', '제일 기억에 남는 일은?', '지금 멘탈은?', '오늘의 나에게 줄 보상은?'];

export function WriteScreen({ initial, initialCharacter, onCancel, onSubmit }: Props) {
  const [step, setStep] = useState(0);
  const [character, setCharacter] = useState<CharacterId | null>(initialCharacter ?? null);
  const [labor, setLabor] = useState<LaborType | null>(initial?.labor ?? null);
  const [event, setEvent] = useState(initial?.event ?? '');
  const [mood, setMood] = useState<MoodType | null>(initial?.mood ?? null);
  const [rewards, setRewards] = useState<string[]>(initial?.rewards ?? []);
  const [custom, setCustom] = useState('');

  const next = () => setStep((s) => Math.min(4, s + 1));
  const back = () => (step === 0 ? onCancel() : setStep((s) => s - 1));

  const toggleReward = (r: string) =>
    setRewards((list) => (list.includes(r) ? list.filter((x) => x !== r) : list.length >= MAX_REWARDS ? list : [...list, r]));

  const addCustom = () => {
    const v = custom.trim().slice(0, 20);
    if (!v) return;
    setRewards((list) => (list.includes(v) || list.length >= MAX_REWARDS ? list : [...list, v]));
    setCustom('');
  };

  const canNext = [character !== null, labor !== null, event.trim().length > 0, mood !== null, rewards.length > 0][step];

  const pick = (fn: () => void) => {
    fn();
    setTimeout(next, 220);
  };

  return (
    <div className="screen no-nav write">
      <div className="write-top">
        <RoundButton onClick={back} aria-label="뒤로">
          ←
        </RoundButton>
        <div className="step-dots" aria-label={`${step + 1}/5`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Crayon
              key={`${i}-${i <= step}`}
              as="span"
              shape="ellipse"
              fill={i <= step ? C.green : undefined}
              strokeWidth={1.6}
              seed={i + 2}
              className="step-dot"
            />
          ))}
        </div>
      </div>

      <div key={step} className="q-body">
        {step > 0 && <span className="q-no">Q{step}</span>}
        <h2 className="q-title">{TITLES[step]}</h2>

        {step === 0 && (
          <div className="char-list">
            {CHARACTERS.map((c, i) => (
              <Crayon
                key={`${c.id}-${character === c.id}`}
                as="button"
                className="char-card"
                fill={character === c.id ? C.pink : C.paper}
                hatch={character === c.id}
                radius={24}
                seed={70 + i}
                onClick={() => pick(() => setCharacter(c.id))}
              >
                <img src={`/images/char-${c.id}.png`} alt="" />
                <span>
                  <b>{c.name}</b>
                  <small>{c.short}</small>
                </span>
              </Crayon>
            ))}
          </div>
        )}

        {step === 1 && (
          <div className="opt-grid">
            {LABOR_OPTIONS.map((o, i) => (
              <Crayon
                key={`${o.value}-${labor === o.value}`}
                as="button"
                className="opt"
                fill={labor === o.value ? C.pink : C.paper}
                hatch={labor === o.value}
                radius={24}
                seed={10 + i}
                onClick={() => pick(() => setLabor(o.value))}
              >
                <Art name={`labor-${o.value}`} size={76} />
                <b>{o.label}</b>
                <small>{o.desc}</small>
              </Crayon>
            ))}
          </div>
        )}

        {step === 2 && (
          <>
            <Crayon className="ta-wrap" fill={C.paper} hatch={false} radius={20} seed={5}>
              <textarea
                autoFocus
                maxLength={MAX_EVENT}
                placeholder="야근하고 편의점 푸딩을 먹었다"
                value={event}
                onChange={(e) => setEvent(e.target.value)}
              />
              <span className="ta-count">
                {event.length}/{MAX_EVENT}
              </span>
            </Crayon>
            <div className="chip-row">
              {EVENT_EXAMPLES.slice(0, 3).map((ex, i) => (
                <Crayon key={ex} as="button" shape="pill" className="chip ghost" stroke="#b9a48e" strokeWidth={1.4} seed={40 + i} onClick={() => setEvent(ex)}>
                  {ex}
                </Crayon>
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <div className="opt-grid">
            {MOOD_OPTIONS.map((o, i) => (
              <Crayon
                key={`${o.value}-${mood === o.value}`}
                as="button"
                className="opt"
                fill={mood === o.value ? C.pink : C.paper}
                hatch={mood === o.value}
                radius={24}
                seed={20 + i}
                onClick={() => pick(() => setMood(o.value))}
              >
                <Art name={`mood-${o.value}`} size={76} />
                <b>{o.label}</b>
                <small>{o.sound}</small>
              </Crayon>
            ))}
          </div>
        )}

        {step === 4 && (
          <>
            <div className="chip-row">
              {[...REWARD_TAGS, ...rewards.filter((r) => !REWARD_TAGS.includes(r))].map((r, i) => {
                const on = rewards.includes(r);
                return (
                  <Crayon
                    key={`${r}-${on}`}
                    as="button"
                    shape="pill"
                    className="chip"
                    fill={on ? C.yellow : C.paper}
                    hatch={on}
                    strokeWidth={1.6}
                    seed={60 + i}
                    onClick={() => toggleReward(r)}
                  >
                    {r}
                  </Crayon>
                );
              })}
            </div>
            <div className="custom-row">
              <Crayon className="input-wrap" shape="pill" fill={C.paper} hatch={false} seed={8}>
                <input
                  placeholder="직접 쓰기"
                  value={custom}
                  maxLength={20}
                  onChange={(e) => setCustom(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) addCustom();
                  }}
                />
              </Crayon>
              <CButton color={C.yellow} onClick={addCustom} disabled={!custom.trim() || rewards.length >= MAX_REWARDS} className="small">
                +
              </CButton>
            </div>
          </>
        )}
      </div>

      {(step === 2 || step === 4 || (step === 0 && character) || (step === 1 && labor) || (step === 3 && mood)) && (
        <div className="write-next">
          {step < 4 ? (
            <CButton color={C.pink} onClick={next} disabled={!canNext} seed={2}>
              다음
            </CButton>
          ) : (
            <CButton
              color={C.pink}
              disabled={!canNext || !labor || !mood || !character}
              seed={3}
              onClick={() => labor && mood && character && onSubmit({ labor, event: event.trim(), mood, rewards }, character)}
            >
              <Art name="crayon" size={30} />
              그림일기 완성
            </CButton>
          )}
        </div>
      )}
    </div>
  );
}
