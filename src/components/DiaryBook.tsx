import { useRef, useState } from 'react';
import type { DiaryEntry } from '../types';
import { THEMES } from '../data/themes';
import { DiaryViewer } from './DiaryViewer';
import { RoundButton } from './ui';

type Props = {
  /** 날짜순(오래된 것 → 최신) */
  entries: DiaryEntry[];
  startId: string;
  redrawing: boolean;
  canRedraw: boolean;
  onClose: () => void;
  onRedraw: (e: DiaryEntry) => void;
  onRewrite: (e: DiaryEntry) => void;
  onDelete: (e: DiaryEntry) => void;
  toast: (msg: string) => void;
};

/**
 * 작성한 일기들을 한 권의 일기장처럼 넘겨 보는 창.
 * 좌우 화살표 또는 좌우로 밀어서 페이지를 넘긴다.
 */
export function DiaryBook({ entries, startId, redrawing, canRedraw, onClose, onRedraw, onRewrite, onDelete, toast }: Props) {
  const [id, setId] = useState(startId);
  const [dir, setDir] = useState<'next' | 'prev' | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  // 지워져서 없으면 가까운 페이지로
  let idx = entries.findIndex((e) => e.id === id);
  if (idx < 0) idx = Math.min(entries.length - 1, Math.max(0, entries.findIndex((e) => e.id > id)));
  const entry = entries[idx];
  if (!entry) return null;

  const go = (d: 1 | -1) => {
    const n = entries[idx + d];
    if (!n || redrawing) return;
    setDir(d > 0 ? 'next' : 'prev');
    setId(n.id);
  };

  return (
    <div className="modal-backdrop" onClick={() => !redrawing && onClose()}>
      <div
        className="modal full book"
        style={{ background: THEMES[entry.analysis.themeCode]?.backdrop }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="일기 보기"
      >
        <div className="book-top">
          <RoundButton onClick={() => go(-1)} disabled={idx === 0 || redrawing} aria-label="이전 일기">
            ‹
          </RoundButton>
          <span className="book-page">
            {idx + 1} <small>/ {entries.length}</small>
          </span>
          <RoundButton onClick={() => go(1)} disabled={idx === entries.length - 1 || redrawing} aria-label="다음 일기">
            ›
          </RoundButton>
          <span className="book-close">
            <RoundButton onClick={onClose} disabled={redrawing} aria-label="닫기">
              ✕
            </RoundButton>
          </span>
        </div>

        <div
          className={`book-body ${dir ? `turn-${dir}` : ''}`}
          key={entry.id}
          onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
          onPointerUp={(e) => {
            const s = swipe.current;
            swipe.current = null;
            if (!s) return;
            const dx = e.clientX - s.x;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(dx < 0 ? 1 : -1);
          }}
        >
          <DiaryViewer
            entry={entry}
            redrawing={redrawing}
            canRedraw={canRedraw}
            onRedraw={() => onRedraw(entry)}
            onRewrite={() => onRewrite(entry)}
            onDelete={() => onDelete(entry)}
            toast={toast}
          />
        </div>
      </div>
    </div>
  );
}
