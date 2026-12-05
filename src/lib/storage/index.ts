import { firebaseStore, isFirebaseConfigured } from './firebase';
import { localStore } from './local';
import type { DiaryStore } from './types';

export const store: DiaryStore = isFirebaseConfigured() ? firebaseStore : localStore;
export type { DiaryStore };
