import { createStore, del, set, values } from 'idb-keyval';
import type { DiaryEntry } from '../../types';
import { byDate, withId, type DiaryStore } from './types';

/** 브라우저 IndexedDB 저장소 (Firebase 미설정 시 기본값). 키 = 일기 id */
const idb = createStore('labor-diary', 'entries');

export const localStore: DiaryStore = {
  kind: 'local',
  async list() {
    const all = (await values<DiaryEntry>(idb)) ?? [];
    return all.map(withId).sort(byDate);
  },
  async save(entry) {
    await set(entry.id, entry, idb);
    return entry;
  },
  remove: (id) => del(id, idb),
};
