import type { DiaryEntry } from '../../types';
import { byDate, withId, type DiaryStore } from './types';

/**
 * Firebase 저장소.
 * - Auth: 익명 로그인 (기기별 사용자)
 * - Firestore: users/{uid}/diaries/{id}  (이미지 제외 메타데이터)
 * - Storage:   users/{uid}/diaries/{id}.jpg (그림)
 * .env.local 에 VITE_FIREBASE_* 값을 넣으면 자동으로 활성화됩니다.
 */
const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isFirebaseConfigured = () =>
  Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

type Ctx = {
  uid: string;
  fs: typeof import('firebase/firestore');
  st: typeof import('firebase/storage');
  db: import('firebase/firestore').Firestore;
  storage: import('firebase/storage').FirebaseStorage;
};

let ctxPromise: Promise<Ctx> | null = null;

function ctx(): Promise<Ctx> {
  if (!ctxPromise) {
    ctxPromise = (async () => {
      const [{ initializeApp }, auth, fs, st] = await Promise.all([
        import('firebase/app'),
        import('firebase/auth'),
        import('firebase/firestore'),
        import('firebase/storage'),
      ]);
      const app = initializeApp(firebaseConfig);
      const a = auth.getAuth(app);
      const user =
        a.currentUser ??
        (await new Promise<import('firebase/auth').User | null>((resolve) => {
          const off = auth.onAuthStateChanged(a, (u) => {
            off();
            resolve(u);
          });
        })) ??
        (await auth.signInAnonymously(a)).user;
      return { uid: user.uid, fs, st, db: fs.getFirestore(app), storage: st.getStorage(app) };
    })();
  }
  return ctxPromise;
}

const strip = (e: DiaryEntry) => {
  const { imageDataUrl: _omit, ...rest } = e;
  void _omit;
  return JSON.parse(JSON.stringify(rest)) as Omit<DiaryEntry, 'imageDataUrl'>;
};

export const firebaseStore: DiaryStore = {
  kind: 'firebase',
  async list() {
    const { fs, db, uid } = await ctx();
    const snap = await fs.getDocs(fs.collection(db, 'users', uid, 'diaries'));
    return snap.docs.map((d) => withId({ ...(d.data() as DiaryEntry), id: d.id })).sort(byDate);
  },
  async save(entry) {
    const { fs, st, db, storage, uid } = await ctx();
    let imageUrl = entry.imageUrl;
    if (entry.imageDataUrl?.startsWith('data:')) {
      const r = st.ref(storage, `users/${uid}/diaries/${entry.id}.jpg`);
      await st.uploadString(r, entry.imageDataUrl, 'data_url');
      imageUrl = await st.getDownloadURL(r);
    }
    const saved: DiaryEntry = { ...entry, imageUrl, imageDataUrl: undefined };
    await fs.setDoc(fs.doc(db, 'users', uid, 'diaries', entry.id), strip(saved));
    // 화면에서는 방금 생성한 data URL을 계속 사용 (이미지 저장/공유 시 CORS 문제 방지)
    return { ...saved, imageDataUrl: entry.imageDataUrl };
  },
  async remove(id) {
    const { fs, st, db, storage, uid } = await ctx();
    await fs.deleteDoc(fs.doc(db, 'users', uid, 'diaries', id));
    await st.deleteObject(st.ref(storage, `users/${uid}/diaries/${id}.jpg`)).catch(() => undefined);
  },
};
