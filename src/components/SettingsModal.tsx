import { useState, type CSSProperties } from 'react';
import type { AppSettings } from '../types';
import { Crayon } from './Crayon';
import { C, CButton, RoundButton } from './ui';
import { play, setBgmEnabled, setBgmVolume, setSfxEnabled, setSfxVolume } from '../lib/sfx';

type Props = {
  settings: AppSettings;
  storageKind: 'local' | 'firebase';
  onSave: (s: AppSettings) => void;
  onClose: () => void;
  onClearData?: () => void;
};

export function SettingsModal({ settings, storageKind, onSave, onClose, onClearData }: Props) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const set = <K extends keyof AppSettings>(k: K, v: AppSettings[K]) => setDraft((d) => ({ ...d, [k]: v }));

  /** 소리 설정은 고르는 즉시 들려 준다 */
  const setBgm = (on: boolean) => {
    set('bgm', on);
    setBgmEnabled(on);
  };
  const setSound = (on: boolean) => {
    set('sound', on);
    setSfxEnabled(on);
  };
  /** 저장하지 않고 닫으면 원래 소리 설정으로 되돌린다 */
  const close = () => {
    setBgmEnabled(settings.bgm);
    setBgmVolume(settings.bgmVolume);
    setSfxEnabled(settings.sound);
    setSfxVolume(settings.sfxVolume);
    onClose();
  };

  const Volume = ({ value, disabled, onChange, onDone, label }: { value: number; disabled: boolean; onChange: (v: number) => void; onDone?: () => void; label: string }) => (
    <div className={`vol-row ${disabled ? 'off' : ''}`}>
      <svg className="vol-ico" viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="#fde49b" />
        {value > 0 && <path d="M15.5 9.5a3.5 3.5 0 0 1 0 5" />}
        {value >= 0.5 && <path d="M18 7a7 7 0 0 1 0 10" />}
        {value === 0 && <path d="M16 10l4 4M20 10l-4 4" />}
      </svg>
      <input
        type="range"
        className="vol-slider"
        min={0}
        max={100}
        step={5}
        value={Math.round(value * 100)}
        disabled={disabled}
        aria-label={`${label} 크기`}
        style={{ '--v': `${Math.round(value * 100)}%` } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        onPointerUp={onDone}
        onKeyUp={onDone}
      />
      <span className="vol-num">{Math.round(value * 100)}</span>
    </div>
  );

  const Seg = <T extends string>({ value, options, onPick }: { value: T; options: { v: T; label: string }[]; onPick: (v: T) => void }) => (
    <div className="chip-row">
      {options.map((o, i) => (
        <Crayon
          key={`${o.v}-${value === o.v}`}
          as="button"
          type="button"
          shape="pill"
          className="chip"
          fill={value === o.v ? C.yellow : C.paper}
          hatch={value === o.v}
          strokeWidth={1.6}
          seed={110 + i}
          onClick={() => onPick(o.v)}
        >
          {o.label}
        </Crayon>
      ))}
    </div>
  );

  return (
    <div className="modal-backdrop" onClick={close}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="sheet-top">
          <span className="sheet-title">설정</span>
          <RoundButton onClick={close} aria-label="닫기">
            ✕
          </RoundButton>
        </div>

        <div className="field">
          <label>그림 품질</label>
          <Seg
            value={draft.imageQuality}
            options={[
              { v: 'low', label: '빠르게' },
              { v: 'medium', label: '보통' },
              { v: 'high', label: '정성껏' },
            ]}
            onPick={(v) => set('imageQuality', v)}
          />
        </div>

        <div className="field">
          <label>배경음악</label>
          <Seg
            value={draft.bgm ? 'on' : 'off'}
            options={[
              { v: 'on', label: '켜기' },
              { v: 'off', label: '끄기' },
            ]}
            onPick={(v) => setBgm(v === 'on')}
          />
          <Volume
            label="배경음악"
            value={draft.bgmVolume}
            disabled={!draft.bgm}
            onChange={(v) => {
              set('bgmVolume', v);
              setBgmVolume(v);
            }}
          />
        </div>

        <div className="field">
          <label>효과음</label>
          <Seg
            value={draft.sound ? 'on' : 'off'}
            options={[
              { v: 'on', label: '켜기' },
              { v: 'off', label: '끄기' },
            ]}
            onPick={(v) => setSound(v === 'on')}
          />
          <Volume
            label="효과음"
            value={draft.sfxVolume}
            disabled={!draft.sound}
            onChange={(v) => {
              set('sfxVolume', v);
              setSfxVolume(v);
            }}
            onDone={() => play('tap')}
          />
        </div>

        <CButton color={C.pink} className="block" type="button" onClick={() => onSave(draft)}>
          저장
        </CButton>

        <div className="settings-foot">
          <span>{storageKind === 'firebase' ? 'Firebase에 저장 중' : '이 기기에 저장 중'}</span>
          {onClearData && (
            <button className="text-btn" type="button" onClick={onClearData}>
              모든 일기 지우기
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
