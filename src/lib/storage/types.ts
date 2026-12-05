import type { DiaryEntry } from '../../types';

export interface DiaryStore {
  kind: 'local' | 'firebase';
  /** 날짜순(오래된 것 → 최신) */
  list(): Promise<DiaryEntry[]>;
  save(entry: DiaryEntry): Promise<DiaryEntry>;
  remove(id: string): Promise<void>;
}

/** 예전(하루 1개) 데이터는 id 가 없으므로 dateKey 를 id 로 쓴다 */
export const withId = (e: DiaryEntry): DiaryEntry => (e.id ? e : { ...e, id: e.dateKey });

export const byDate = (a: DiaryEntry, b: DiaryEntry) => a.dateKey.localeCompare(b.dateKey) || a.createdAt - b.createdAt;
