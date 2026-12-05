import { useState } from 'react';
import type { AppSettings } from '../types';
import { Crayon } from './Crayon';
import { C, CButton, RoundButton } from './ui';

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
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="sheet-top">
          <span className="sheet-title">설정</span>
          <RoundButton onClick={onClose} aria-label="닫기">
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
          <label>효과음</label>
          <Seg
            value={draft.sound ? 'on' : 'off'}
            options={[
              { v: 'on', label: '켜기' },
              { v: 'off', label: '끄기' },
            ]}
            onPick={(v) => set('sound', v === 'on')}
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
            onPick={(v) => set('bgm', v === 'on')}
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
