import type { AiAnalysis, AppSettings, CharacterId, DiaryAnswers } from '../types';
import { characterOf, IMAGE_STYLE } from '../data/characters';
import { laborOf, moodOf } from '../data/questions';
import { MOOD_THEME, MOOD_WEATHER } from '../data/themes';

/**
 * OpenAI 호출은 모두 우리 서버(/api)를 거친다. 키는 서버(.env.local / Firebase 비밀값)에만 있다.
 */
export class OpenAIError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function api<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new OpenAIError('네트워크 연결을 확인해 주세요.', 0);
  }
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    /* noop */
  }
  if (!res.ok) throw new OpenAIError(data?.error?.message ?? `요청 실패 (${res.status})`, res.status, data?.error?.code);
  return data as T;
}

/** 서버에 OpenAI 키가 준비되어 있는지 */
export async function checkServer(): Promise<boolean> {
  try {
    return (await api<{ ready: boolean }>('/health')).ready;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* 1단계: 답변 분석 → 테마 JSON + 영어 이미지 프롬프트                    */
/* ------------------------------------------------------------------ */

const ANALYSIS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['themeCode', 'weatherIcon', 'stampText', 'diaryTitle', 'diarySummary', 'imagePrompt'],
  properties: {
    themeCode: { type: 'string', enum: ['cream_grid', 'pink_grid', 'rain_blue', 'foggy_beige'] },
    weatherIcon: { type: 'string', enum: ['sunny', 'cloudy', 'rainy', 'rainbow'] },
    stampText: { type: 'string', description: '도장 문구, 한국어 2~7자' },
    diaryTitle: { type: 'string', description: '오늘 일기 제목, 한국어 4~14자' },
    diarySummary: { type: 'string', description: '한국어 2~3문장 그림일기 본문' },
    imagePrompt: { type: 'string', description: 'English scene description, 60-110 words' },
  },
} as const;

function systemPrompt() {
  return `너는 '나의 토벌 일기'라는 그림일기 앱의 일기 편집자이자 아트 디렉터야.
세계관 감성: 작고 동글동글한 친구들이 풀 뽑기(단순 노동), 토벌(힘든 일), 보수(월급)로 살아가는 세계. 귀엽지만 현실적인 노동, 소소한 보상, 짠함과 따뜻함.

사용자의 한국어 답변을 읽고 아래 JSON 필드를 만들어:

1) themeCode — 일기장 종이 테마
   - cream_grid: 따뜻한 크림색 모눈종이 (씩씩함/의욕)
   - pink_grid: 크림 모눈종이 + 분홍 테두리 (행복/설렘)
   - rain_blue: 연한 하늘색 빗방울 무늬 + 구겨진 종이 (슬픔/억울/지침)
   - foggy_beige: 회빛 베이지 + 흐릿한 외곽선 (멍함/번아웃/무기력)
   기본은 멘탈 상태를 따르되, 사건 내용이 분명히 다른 감정을 말하면 그에 맞춰도 돼.
2) weatherIcon — 오늘의 마음 날씨: sunny(맑음) / cloudy(흐림) / rainy(비) / rainbow(무지개: 힘들었지만 결국 좋게 끝났거나 아주 행복한 날)
3) stampText — 노동 확인 도장 문구. 한국어 2~7자, 귀엽고 짧게. 예: "토벌 완료!", "수고했어", "보수 GET", "휴식 최고", "풀 뽑기 장인"
4) diaryTitle — 오늘 일기 제목. 한국어 4~14자. 예: "편의점 푸딩의 밤"
5) diarySummary — 그림일기 본문. 한국어 2~3문장, 70~130자. 1인칭 반말 일기체("~했다.", "~해야지."). 오늘의 사건과 보상을 구체적으로 담고, 마지막 문장은 스스로를 다독이는 짠하고 따뜻한 한마디. 이모지와 해시태그 금지.
6) imagePrompt — 영어 장면 묘사 60~110단어. 주인공 캐릭터 한 마리가 오늘의 사건 속에 있는 장면. 반드시 포함: 캐릭터의 포즈와 몸짓, 얼굴 표정(멘탈 상태 반영), 사건과 보상에 등장하는 현실적인 소품(편의점 푸딩, 노트북, 이불 등), 구체적인 배경 장소, 시간대, 전체 색감(밤이나 비 오는 날이어도 어둡지 않은 밝은 파스텔 톤, 극적인 조명·빛 번짐 묘사 금지).
   규칙: 캐릭터는 "the character"라고만 지칭하고 외형 묘사·이름은 쓰지 마(별도로 붙임). 기존 만화/애니/브랜드/캐릭터 이름 절대 금지. 이미지 안에 글자·숫자·말풍선이 들어가지 않게. 화풍 설명도 쓰지 마(별도로 붙임).`;
}

function userPrompt(a: DiaryAnswers, characterId: CharacterId) {
  const labor = laborOf(a.labor);
  const mood = moodOf(a.mood);
  const ch = characterOf(characterId);
  return `[오늘의 답변]
Q1. 오늘의 노동 유형: ${labor.label} (${labor.desc})
Q2. 가장 기억에 남는 사건: ${a.event.trim() || '(특별한 일 없음)'}
Q3. 멘탈 & 컨디션: ${mood.label} (${mood.sound})
Q4. 나에게 주는 작은 보상: ${a.rewards.join(', ') || '(없음)'}

[오늘 그림의 주인공 성격] ${ch.personality}
이 성격이 자연스럽게 드러나는 포즈/표정으로 장면을 연출해 줘.`;
}

function sanitizeAnalysis(raw: any, a: DiaryAnswers): AiAnalysis {
  const fallback = localAnalysis(a);
  const pick = <T extends string>(v: any, allowed: readonly T[], fb: T): T => (allowed.includes(v) ? v : fb);
  return {
    themeCode: pick(raw?.themeCode, ['cream_grid', 'pink_grid', 'rain_blue', 'foggy_beige'] as const, fallback.themeCode),
    weatherIcon: pick(raw?.weatherIcon, ['sunny', 'cloudy', 'rainy', 'rainbow'] as const, fallback.weatherIcon),
    stampText: String(raw?.stampText || fallback.stampText).slice(0, 9),
    diaryTitle: String(raw?.diaryTitle || fallback.diaryTitle).slice(0, 18),
    diarySummary: String(raw?.diarySummary || fallback.diarySummary),
    imagePrompt: String(raw?.imagePrompt || fallback.imagePrompt),
  };
}

export async function analyzeAnswers(answers: DiaryAnswers, characterId: CharacterId): Promise<AiAnalysis> {
  const { text } = await api<{ text: string }>('/analyze', {
    instructions: systemPrompt(),
    input: userPrompt(answers, characterId),
    schema: ANALYSIS_SCHEMA,
  });
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new OpenAIError('AI 응답을 해석하지 못했어요.', 500);
  return sanitizeAnalysis(JSON.parse(match[0]), answers);
}

/* ------------------------------------------------------------------ */
/* 키 없이 체험(데모) / LLM 실패 시 사용하는 규칙 기반 분석                */
/* ------------------------------------------------------------------ */

/** 받침 유무에 따라 조사 선택 (예: 푸딩을 / 이불을 / 간식을 / 늦잠을 / 맥주를) */
function josa(word: string, withBatchim: string, without: string) {
  const code = word.trim().charCodeAt(word.trim().length - 1);
  if (code < 0xac00 || code > 0xd7a3) return without;
  return (code - 0xac00) % 28 ? withBatchim : without;
}

export function localAnalysis(a: DiaryAnswers): AiAnalysis {
  const labor = laborOf(a.labor);
  const event = a.event.trim().replace(/[.!?。]+$/, '') || '특별한 일 없이 하루가 지나갔다';
  const reward = a.rewards[0] ?? '따뜻한 이불';
  const weather = a.labor === 'payday' && (a.mood === 'happy' || a.mood === 'brave') ? 'rainbow' : MOOD_WEATHER[a.mood];
  const closers: Record<DiaryAnswers['mood'], string> = {
    brave: '내일도 우라! 하고 힘내 봐야지.',
    teary: '울어도 괜찮아, 오늘도 끝까지 해냈으니까.',
    blank: '영혼은 잠깐 외출했지만, 몸은 집에 잘 돌아왔다.',
    happy: '이런 날이 있어서 또 살아간다. 하아~',
  };
  const titles: Record<DiaryAnswers['labor'], string> = {
    weeding: '풀 뽑기의 하루',
    subjugation: '오늘도 토벌 완료',
    payday: '보수 받는 날',
    rest: '아무것도 안 한 날',
  };
  return {
    themeCode: MOOD_THEME[a.mood],
    weatherIcon: weather,
    stampText: labor.defaultStamp,
    diaryTitle: titles[a.labor],
    diarySummary: `오늘은 ${event}. 그래서 나에게 ${reward}${josa(reward, '을', '를')} 선물하기로 했다. ${closers[a.mood]}`,
    imagePrompt: `The character is ${
      { brave: 'standing tall with a determined face and a tiny raised fist', teary: 'sitting down with big teary eyes and trembling lips', blank: 'staring into space with empty dot eyes, a tiny wisp floating above its head', happy: 'smiling with closed happy eyes and rosy cheeks' }[a.mood]
    }, in a cozy small room at night, surrounded by everyday props related to the day, with a small ${reward} as a reward nearby. Soft warm lamp light, pastel colors.`,
  };
}

/* ------------------------------------------------------------------ */
/* 2단계: 이미지 생성                                                    */
/* ------------------------------------------------------------------ */

export function buildImagePrompt(scene: string, characterId: CharacterId) {
  const ch = characterOf(characterId);
  return `The attached image shows the official design of ${ch.look}. Draw this character in a new scene, keeping it exactly faithful to the official design. Ignore the pink background and the basket in the attached image.

${IMAGE_STYLE}

Main character: ${ch.look}. Personality: ${ch.personality}.

Scene: ${scene}`;
}

export async function generateImage(settings: AppSettings, prompt: string, characterId: CharacterId): Promise<string> {
  const { b64, format } = await api<{ b64: string; format: string }>('/image', { prompt, quality: settings.imageQuality, characterId });
  return `data:image/${format};base64,${b64}`;
}

export function friendlyError(e: unknown): string {
  if (e instanceof OpenAIError) {
    if (e.code === 'no_server_key') return '서버에 그림 키가 아직 없어요.';
    if (e.status === 401) return '서버의 OpenAI 키가 올바르지 않아요.';
    if (e.code === 'rate_limited') return e.message;
    if (e.status === 429) return '그림 요청이 몰렸어요. 잠시 후 다시 해 주세요.';
    if (e.status === 0) return e.message;
    if (/safety|moderation|policy/i.test(e.message)) return '안전 정책 때문에 그림을 그리지 못했어요. 사건 내용을 조금 바꿔서 다시 그려 보세요.';
    return e.message;
  }
  return e instanceof Error ? e.message : '알 수 없는 오류가 발생했어요.';
}
