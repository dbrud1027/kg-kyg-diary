import { useLayoutEffect, useRef, useState } from 'react';
import type { DiaryEntry } from '../types';
import { DiaryPage } from './DiaryPage';
import { downloadDiaryImage, shareDiaryImage } from '../lib/exportImage';
import { formatKoreanDate } from '../lib/date';
import { THEMES } from '../data/themes';
import { C, IconAction } from './ui';

type Props = {
  entry: DiaryEntry;
  fresh?: boolean;
  warning?: string;
  redrawing?: boolean;
  canRedraw: boolean;
  onRedraw: () => void;
  onRewrite: () => void;
  onDelete?: () => void;
  toast: (msg: string) => void;
  /** 결과창: 다시 그리기 대신 '전체 일기 보기' 버튼을 보여 준다 */
  onViewAll?: () => void;
};

/**
 * 일기장을 남은 세로 공간에 맞춰 축소해서 보여 준다 (화면이 길어지지 않게).
 * 저장/공유 이미지는 축소 전 원래 크기의 .diary-frame 을 캡처하므로 화질에 영향 없음.
 */
function useFitScale(boxRef: React.RefObject<HTMLDivElement | null>, pageRef: React.RefObject<HTMLDivElement | null>) {
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const box = boxRef.current;
    const page = pageRef.current;
    if (!box || !page) return;
    const up = () => {
      const h = page.offsetHeight;
      if (!h) return;
      setK(Math.min(1, Math.max(0.5, box.clientHeight / h)));
    };
    up();
    const ro = new ResizeObserver(up);
    ro.observe(box);
    ro.observe(page);
    return () => ro.disconnect();
  }, [boxRef, pageRef]);
  return k;
}

export function DiaryViewer({ entry, fresh, warning, redrawing, onRedraw, onRewrite, onDelete, toast, onViewAll }: Props) {
  const pageRef = useRef<HTMLDivElement>(null);
  const fitRef = useRef<HTMLDivElement>(null);
  const k = useFitScale(fitRef, pageRef);
  const [busy, setBusy] = useState<'save' | 'share' | null>(null);
  const filename = `토벌일기_${entry.dateKey}.png`;
  const backdrop = THEMES[entry.analysis.themeCode]?.backdrop ?? '#fff4e4';

  const save = async () => {
    if (!pageRef.current) return;
    setBusy('save');
    try {
      await downloadDiaryImage(pageRef.current, filename, backdrop);
      toast('저장했어요');
    } catch {
      toast('저장에 실패했어요');
    } finally {
      setBusy(null);
    }
  };

  const share = async () => {
    if (!pageRef.current) return;
    setBusy('share');
    try {
      const r = await shareDiaryImage(
        pageRef.current,
        backdrop,
        filename,
        `${formatKoreanDate(entry.dateKey)} · ${entry.analysis.diaryTitle}`,
        `${entry.analysis.diarySummary}\n#나의토벌일기`,
      );
      if (r === 'downloaded') toast('이미지로 저장했어요');
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') toast('공유에 실패했어요');
    } finally {
      setBusy(null);
    }
  };

  const note = redrawing ? null : entry.imageError ? `그림 실패: ${entry.imageError}` : warning;

  return (
    <div className={`viewer ${fresh ? 'fresh' : ''}`}>
      <div className="diary-fit" ref={fitRef}>
        <div className="diary-scale" style={{ transform: `translateY(-50%) scale(${k})` }}>
          <div className="diary-frame" ref={pageRef}>
            <DiaryPage entry={entry} drawing={redrawing} />
          </div>
        </div>
      </div>

      {note && <p className="note">{note}</p>}

      <div className="actions">
        <IconAction art="save" label={busy === 'save' ? '저장 중' : '저장'} onClick={save} disabled={!!busy || redrawing} />
        <IconAction art="share" label="공유" onClick={share} disabled={!!busy || redrawing} color={C.blue} />
        {onViewAll ? (
          <>
            <IconAction art="eraser" label="다시 쓰기" onClick={onRewrite} disabled={redrawing} color={C.pink} />
            <IconAction art="nav-book" label="전체 일기" onClick={onViewAll} disabled={!!busy} color={C.yellow} />
          </>
        ) : (
          <>
            <IconAction art="crayon" label={redrawing ? '그리는 중' : '다시 그리기'} onClick={onRedraw} disabled={!!busy || redrawing} color={C.green} />
            <IconAction art="eraser" label="다시 쓰기" onClick={onRewrite} disabled={redrawing} color={C.pink} />
          </>
        )}
      </div>

      {onDelete && (
        <button className="text-btn" onClick={onDelete}>
          지우기
        </button>
      )}
    </div>
  );
}
