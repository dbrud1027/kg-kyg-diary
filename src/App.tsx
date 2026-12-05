import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { MAX_PER_DAY, type AppSettings, type CharacterId, type DiaryAnswers, type DiaryEntry } from './types';
import { loadSettings, saveSettings } from './lib/settings';
import { store } from './lib/storage';
import { runDiaryPipeline, redrawImage, type PipelineStage } from './lib/pipeline';
import { checkServer, friendlyError } from './lib/openai';
import { todayKey, formatShortDate } from './lib/date';
import { THEMES } from './data/themes';
import { BottomNav, type Tab } from './components/BottomNav';
import { SettingsModal } from './components/SettingsModal';
import { installBgm, installClickSfx, setBgmEnabled, setBgmVolume, setSfxEnabled, setSfxVolume } from './lib/sfx';
import { DiaryViewer } from './components/DiaryViewer';
import { DiaryBook } from './components/DiaryBook';
import { Crayon, CrayonDefs } from './components/Crayon';
import { RoundButton } from './components/ui';
import { HomeScreen, type Intro } from './screens/HomeScreen';
import { ShopScreen } from './screens/ShopScreen';
import { balanceOf, checkout, decorOf, loadShop, saveShop, unownedIn, type Preview, type ShopState } from './lib/shop';
import { WriteScreen } from './screens/WriteScreen';
import { GeneratingScreen } from './screens/GeneratingScreen';
import { SplashScreen } from './screens/SplashScreen';
import { CollectionScreen } from './screens/CollectionScreen';

type Flow =
  | null
  | { kind: 'write'; dateKey: string; previous?: DiaryEntry; character?: CharacterId }
  | { kind: 'generating'; stage: PipelineStage; demo: boolean }
  | { kind: 'result'; entry: DiaryEntry; warning?: string };

type Pending = { answers: DiaryAnswers; characterId: CharacterId; dateKey: string; previous?: DiaryEntry };

/** 첫 진입 로딩 화면을 보여 주는 최소 시간 */
const SPLASH_MS = 1600;

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  /* 효과음: 앱 전체 버튼 클릭에 '뽁', 설정에서 끌 수 있음 */
  useEffect(() => installClickSfx(), []);
  useEffect(() => setSfxEnabled(settings.sound), [settings.sound]);
  /* 배경음악: 반복 재생, 설정에서 끌 수 있음 */
  useEffect(() => installBgm(), []);
  useEffect(() => setBgmEnabled(settings.bgm), [settings.bgm]);
  useEffect(() => setBgmVolume(settings.bgmVolume), [settings.bgmVolume]);
  useEffect(() => setSfxVolume(settings.sfxVolume), [settings.sfxVolume]);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>('home');
  const [flow, setFlow] = useState<Flow>(null);
  const [selected, setSelected] = useState(todayKey);
  /** 일기 보기(페이지 넘기기) 창 — 처음 펼칠 일기 id */
  const [bookAt, setBookAt] = useState<string | null>(null);
  const [splash, setSplash] = useState<'on' | 'leaving' | 'off'>('on');
  /** 로딩 화면이 걷힐 때 달력·버튼이 뿅뿅 등장하는 연출 (처음 한 번) */
  const [intro, setIntro] = useState<Intro>('wait');
  const [shop, setShop] = useState<ShopState>(loadShop);
  const [modal, setModal] = useState<null | 'settings'>(null);
  /** 서버에 OpenAI 키가 있으면 true → 자동으로 AI 일기·그림 생성 */
  const [serverReady, setServerReady] = useState(false);
  const [redrawing, setRedrawing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number>(undefined);
  const scrollRef = useRef<HTMLDivElement>(null);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2400);
  }, []);

  const refresh = useCallback(async () => {
    try {
      setEntries(await store.list());
    } catch (e) {
      toast(`일기를 불러오지 못했어요: ${friendlyError(e)}`);
    } finally {
      setLoaded(true);
    }
  }, [toast]);

  useEffect(() => {
    refresh();
    checkServer().then(setServerReady);
  }, [refresh]);

  // 로딩 화면: 최소 SPLASH_MS 동안 보여 주고, 일기를 다 불러온 뒤 사라진다
  useEffect(() => {
    if (!loaded) return;
    const t1 = window.setTimeout(() => setSplash('leaving'), Math.max(0, SPLASH_MS - performance.now()));
    return () => window.clearTimeout(t1);
  }, [loaded]);
  useEffect(() => {
    if (splash === 'on') return;
    setIntro((v) => (v === 'wait' ? 'play' : v));
    const t = window.setTimeout(() => setIntro('done'), 1600);
    return () => window.clearTimeout(t);
  }, [splash]);

  useEffect(() => {
    if (splash !== 'leaving') return;
    const t = window.setTimeout(() => setSplash('off'), 450);
    return () => window.clearTimeout(t);
  }, [splash]);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
  }, [tab, flow?.kind]);

  const updateSettings = (s: AppSettings) => {
    setSettings(s);
    saveSettings(s);
  };

  /* ---------- 일기 생성 ---------- */
  const generate = async (p: Pending) => {
    const demo = !(await checkServer());
    setServerReady(!demo);
    setFlow({ kind: 'generating', stage: 'analyze', demo });
    try {
      const { entry, warning } = await runDiaryPipeline({
        settings,
        answers: p.answers,
        characterId: p.characterId,
        dateKey: p.dateKey,
        others: entries,
        demo,
        previous: p.previous,
        onStage: (stage) => setFlow((f) => (f?.kind === 'generating' ? { ...f, stage } : f)),
      });
      let saved = entry;
      try {
        saved = await store.save(entry);
      } catch (e) {
        toast(`저장에 실패했어요: ${friendlyError(e)}`);
      }
      await refresh();
      setFlow({ kind: 'result', entry: saved, warning });
    } catch (e) {
      toast(friendlyError(e));
      setFlow({ kind: 'write', dateKey: p.dateKey, previous: p.previous, character: p.characterId });
    }
  };

  const submitAnswers = (answers: DiaryAnswers, characterId: CharacterId) => {
    if (flow?.kind !== 'write') return;
    generate({ answers, characterId, dateKey: flow.dateKey, previous: flow.previous });
  };

  const startWrite = (dateKey: string) => {
    if (entries.filter((e) => e.dateKey === dateKey).length >= MAX_PER_DAY) {
      toast('오늘은 더 이상 일기를 쓸 수 없어요!');
      return;
    }
    setBookAt(null);
    setFlow({ kind: 'write', dateKey });
  };

  /** 일기 보기: 고른 날짜의 첫 일기부터, 없으면 가장 최근 일기부터 */
  const openBook = (at?: DiaryEntry) => {
    const target = at ?? entries.find((e) => e.dateKey === selected) ?? entries[entries.length - 1];
    if (target) setBookAt(target.id);
  };

  /* ---------- 다시 그리기 / 다시 쓰기 / 삭제 ---------- */
  const redraw = async (entry: DiaryEntry, place: 'result' | 'viewer') => {
    if (!serverReady) {
      toast('지금은 그림을 그릴 수 없어요');
      return;
    }
    setRedrawing(true);
    try {
      const updated = await store.save(await redrawImage(settings, entry));
      await refresh();
      if (place === 'result') setFlow({ kind: 'result', entry: updated });
      toast('새 그림을 그렸어요!');
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      setRedrawing(false);
    }
  };

  const rewrite = (entry: DiaryEntry) => {
    setBookAt(null);
    setFlow({ kind: 'write', dateKey: entry.dateKey, previous: entry, character: entry.characterId });
  };

  const remove = async (entry: DiaryEntry) => {
    if (!window.confirm(`${formatShortDate(entry.dateKey)} '${entry.analysis.diaryTitle}' 일기를 지울까요? 되돌릴 수 없어요.`)) return;
    await store.remove(entry.id);
    if (entries.length <= 1) setBookAt(null);
    await refresh();
    toast('일기를 지웠어요');
  };

  const clearAll = async () => {
    if (!window.confirm(`저장된 일기 ${entries.length}개를 모두 지울까요? 되돌릴 수 없어요.`)) return;
    for (const e of entries) await store.remove(e.id);
    await refresh();
    setModal(null);
    toast('모든 일기를 지웠어요');
  };

  /* ---------- 상점 ---------- */
  const balance = balanceOf(entries, shop);
  const updateShop = (next: ShopState) => {
    setShop(next);
    saveShop(next);
  };
  const checkoutShop = (p: Preview) => {
    const items = unownedIn(shop, p);
    const cost = items.reduce((n, i) => n + i.price, 0);
    if (cost > balance) {
      toast('코인이 부족해요');
      return;
    }
    updateShop(checkout(shop, p));
    if (items.length) toast(`${items.map((i) => i.name).join(', ')} 구매 완료!`);
  };

  /* ---------- 렌더 ---------- */
  const resultBackdrop =
    flow?.kind === 'result' ? THEMES[flow.entry.analysis.themeCode]?.backdrop : undefined;

  let body: ReactNode;
  if (flow?.kind === 'write') {
    body = (
      <WriteScreen
        dateKey={flow.dateKey}
        initial={flow.previous?.answers}
        initialCharacter={flow.character}
        onCancel={() => setFlow(null)}
        onSubmit={submitAnswers}
      />
    );
  } else if (flow?.kind === 'generating') {
    body = <GeneratingScreen stage={flow.stage} demo={flow.demo} />;
  } else if (flow?.kind === 'result') {
    const entry = flow.entry;
    const close = () => {
      setFlow(null);
      setTab('home');
      setSelected(entry.dateKey);
    };
    body = (
      <div className="screen no-nav result">
        <div className="sheet-top">
          <span className="round-btn-space" />
          <span className="sheet-title">완성!</span>
          <RoundButton onClick={close} aria-label="닫기">
            ✕
          </RoundButton>
        </div>
        <DiaryViewer
          entry={entry}
          fresh
          warning={flow.warning}
          redrawing={redrawing}
          canRedraw={serverReady}
          onRedraw={() => redraw(entry, 'result')}
          onRewrite={() => rewrite(entry)}
          toast={toast}
          onViewAll={() => {
            close();
            openBook(entry);
          }}
        />
        <AutoReturn seconds={10} paused={redrawing} onDone={close} />
      </div>
    );
  } else {
    body = (
      <>
        {tab === 'home' && (
          <HomeScreen
            entries={entries}
            selected={selected}
            onSelect={setSelected}
            onWrite={() => startWrite(selected)}
            onView={() => openBook()}
            onShop={() => setTab('shop')}
            balance={balance}
            decor={decorOf(shop)}
            intro={intro}
          />
        )}
        {tab === 'shop' && <ShopScreen entries={entries} selected={selected} shop={shop} balance={balance} onCheckout={checkoutShop} />}
        {tab === 'collection' && <CollectionScreen entries={entries} />}
      </>
    );
  }

  return (
    <div className="app" style={resultBackdrop ? { background: resultBackdrop } : undefined}>
      <CrayonDefs />
      <div className="app-scroll" ref={scrollRef}>
        {loaded ? body : null}
      </div>
      {!flow && <BottomNav tab={tab} onChange={setTab} onSettings={() => setModal('settings')} />}

      {bookAt && !flow && entries.length > 0 && (
        <DiaryBook
          entries={entries}
          startId={bookAt}
          redrawing={redrawing}
          canRedraw={serverReady}
          onClose={() => setBookAt(null)}
          onRedraw={(e) => redraw(e, 'viewer')}
          onRewrite={rewrite}
          onDelete={remove}
          toast={toast}
        />
      )}

      {modal && (
        <SettingsModal
          settings={settings}
          storageKind={store.kind}
          onClose={() => setModal(null)}
          onSave={(s) => {
            updateSettings(s);
            setModal(null);
            toast('설정을 저장했어요');
          }}
          onClearData={entries.length ? clearAll : undefined}
        />
      )}

      {splash !== 'off' && <SplashScreen leaving={splash === 'leaving'} />}

      {toastMsg && (
        <Crayon className="toast" shape="pill" fill="#fffdf8" hatch={false} seed={77}>
          {toastMsg}
        </Crayon>
      )}
    </div>
  );
}

/** 완성 화면: n초 뒤 첫 화면(달력)으로 돌아간다. 그림을 다시 그리는 동안은 멈춘다 */
function AutoReturn({ seconds, paused, onDone }: { seconds: number; paused: boolean; onDone: () => void }) {
  const [left, setLeft] = useState(seconds);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (paused) return;
    if (left <= 0) {
      done.current();
      return;
    }
    const t = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left, paused]);
  return (
    <p className="auto-return" aria-live="polite">
      <b>{Math.max(0, left)}</b>초 뒤 첫 화면으로 돌아가요…
    </p>
  );
}
