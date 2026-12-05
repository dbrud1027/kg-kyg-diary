// @ts-check
/**
 * 그림일기 서버 API — OpenAI 키는 서버에만 있고 브라우저로는 절대 내려가지 않는다.
 *  - 로컬: vite.config.ts 미들웨어가 .env.local 의 OPENAI_API_KEY 로 호출
 *  - 배포: Firebase Functions(api) 가 Secret Manager 의 OPENAI_API_KEY 로 호출
 *
 * 엔드포인트 (모두 JSON)
 *  GET  /api/health   → { ready }
 *  POST /api/analyze  { instructions, input, schema } → { text, model }
 *  POST /api/image    { prompt, quality }             → { b64, format, model }
 *
 * 아무 요청이나 대신 보내 주는 열린 프록시가 되지 않도록 모델·크기·길이를 서버가 고정한다.
 */

import { readFile } from 'node:fs/promises';

const OPENAI = 'https://api.openai.com/v1';
/** 캐릭터 기준 그림 (functions/refs/{id}.png) — 매 그림마다 같이 보내서 생김새를 고정한다 */
const REFS_DIR = new URL('./refs/', import.meta.url);
const CHARACTER_IDS = ['shiro', 'hachi', 'usa'];

const TEXT_MODELS = ['gpt-5.6-terra', 'gpt-5.6-sol', 'gpt-5.6-luna', 'gpt-5.5', 'gpt-5.4-mini', 'gpt-5.1', 'gpt-5-mini', 'gpt-4.1-mini'];
const IMAGE_MODELS = ['gpt-image-2.6-sunburst', 'gpt-image-2.5-sunburst'];
const QUALITIES = ['low', 'medium', 'high', 'auto'];

/** @type {Map<string, number[]>} */
const hits = new Map();
/** @type {{ text?: string, image?: string }} */
const resolved = {};

class HttpError extends Error {
  /** @param {string} message @param {number} status @param {string} [code] */
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** @param {string} key @param {string} path @param {any} body */
async function openai(key, path, body) {
  const res = await fetch(`${OPENAI}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* noop */
  }
  if (!res.ok) throw new HttpError(data?.error?.message ?? `OpenAI 요청 실패 (${res.status})`, res.status, data?.error?.code ?? data?.error?.type);
  return data;
}

/**
 * 기준 그림을 넣어 그리는 이미지 편집 호출 (multipart)
 * @param {string} key @param {Record<string, string>} fields @param {Buffer} ref
 */
async function openaiEdit(key, fields, ref) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  form.append('image[]', new Blob([ref], { type: 'image/png' }), 'character.png');
  const res = await fetch(`${OPENAI}/images/edits`, { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: form });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* noop */
  }
  if (!res.ok) throw new HttpError(data?.error?.message ?? `OpenAI 요청 실패 (${res.status})`, res.status, data?.error?.code ?? data?.error?.type);
  return data;
}

/** @param {unknown} id */
async function loadRef(id) {
  if (typeof id !== 'string' || !CHARACTER_IDS.includes(id)) return null;
  try {
    return await readFile(new URL(`${id}.png`, REFS_DIR));
  } catch {
    return null;
  }
}

/** @param {any} e */
const isModelError = (e) => e instanceof HttpError && (e.status === 404 || e.code === 'model_not_found' || (e.status === 400 && /model/i.test(e.message)));

/**
 * 선호 모델부터 차례로 시도하고, 성공한 모델은 기억해 둔다.
 * @template T
 * @param {'text'|'image'} kind @param {string[]} prefs @param {(model: string) => Promise<T>} run
 */
async function withModel(kind, prefs, run) {
  const order = [...new Set([resolved[kind], ...prefs].filter(Boolean))];
  let last;
  for (const model of /** @type {string[]} */ (order)) {
    try {
      const out = await run(model);
      resolved[kind] = model;
      return { out, model };
    } catch (e) {
      last = e;
      if (!isModelError(e)) throw e;
    }
  }
  throw last;
}

/** @param {any} data */
function outputText(data) {
  if (typeof data?.output_text === 'string' && data.output_text) return data.output_text;
  const parts = [];
  for (const item of data?.output ?? []) for (const c of item?.content ?? []) if (typeof c?.text === 'string') parts.push(c.text);
  return parts.join('');
}

/** @param {string} ip @param {number} limit */
function rateLimit(ip, limit) {
  if (!limit) return;
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  if (list.length >= limit) throw new HttpError('오늘 그림을 너무 많이 그렸어요. 잠시 후 다시 해 주세요.', 429, 'rate_limited');
  list.push(now);
  hits.set(ip, list);
}

/** @param {unknown} v @param {number} max */
const str = (v, max) => {
  if (typeof v !== 'string' || !v.trim()) throw new HttpError('요청 내용이 비어 있어요.', 400);
  return v.slice(0, max);
};

/**
 * @param {{ method: string, path: string, body: any, ip: string, env: Record<string, string | undefined> }} req
 * @returns {Promise<{ status: number, json: any }>}
 */
export async function handleDiaryApi({ method, path, body, ip, env }) {
  const key = env.OPENAI_API_KEY?.trim();
  const route = path.replace(/^\/api/, '').replace(/\/+$/, '') || '/';
  try {
    if (route === '/health' && method === 'GET') return { status: 200, json: { ready: Boolean(key) } };
    if (method !== 'POST') throw new HttpError('Not found', 404);
    if (!key) throw new HttpError('서버에 OpenAI 키가 아직 설정되지 않았어요.', 503, 'no_server_key');

    if (route === '/analyze') {
      const instructions = str(body?.instructions, 6000);
      const input = str(body?.input, 3000);
      const schema = body?.schema;
      if (!schema || typeof schema !== 'object') throw new HttpError('schema 가 필요해요.', 400);
      const prefs = env.OPENAI_TEXT_MODEL ? [env.OPENAI_TEXT_MODEL, ...TEXT_MODELS] : TEXT_MODELS;
      const { out, model } = await withModel('text', prefs, (m) =>
        openai(key, '/responses', {
          model: m,
          instructions,
          input,
          text: { format: { type: 'json_schema', name: 'diary_theme', strict: true, schema } },
        }),
      );
      return { status: 200, json: { text: outputText(out), model } };
    }

    if (route === '/image') {
      rateLimit(ip, Number(env.RATE_LIMIT_PER_HOUR ?? 30));
      const prompt = str(body?.prompt, 4000);
      const quality = QUALITIES.includes(body?.quality) ? body.quality : env.OPENAI_IMAGE_QUALITY || 'medium';
      const prefs = env.OPENAI_IMAGE_MODEL ? [env.OPENAI_IMAGE_MODEL, ...IMAGE_MODELS] : IMAGE_MODELS;
      const ref = await loadRef(body?.characterId);
      const { out, model } = await withModel('image', prefs, async (m) => {
        const base = { model: m, prompt, size: '1024x1024', n: '1' };
        const extra = { quality, output_format: 'jpeg', output_compression: '85' };
        const isParamError = (/** @type {any} */ e) => e instanceof HttpError && e.status === 400 && /output_|quality|fidelity|parameter/i.test(e.message);
        if (ref) {
          // 기준 그림을 보고 같은 캐릭터를 새 장면에 그린다
          try {
            return await openaiEdit(key, { ...base, ...extra, input_fidelity: 'high' }, ref);
          } catch (e) {
            if (!isParamError(e)) throw e;
            return openaiEdit(key, base, ref);
          }
        }
        try {
          return await openai(key, '/images/generations', { ...base, n: 1, ...extra, output_compression: 85 });
        } catch (e) {
          // 일부 모델은 선택 파라미터를 지원하지 않음 → 최소 파라미터로 재시도
          if (isParamError(e)) return openai(key, '/images/generations', { ...base, n: 1 });
          throw e;
        }
      });
      const item = out?.data?.[0];
      let b64 = item?.b64_json;
      if (!b64 && item?.url) b64 = Buffer.from(await (await fetch(item.url)).arrayBuffer()).toString('base64');
      if (!b64) throw new HttpError('이미지 응답이 비어 있어요.', 502);
      const format = out?.output_format ?? (b64.startsWith('/9j/') ? 'jpeg' : 'png');
      return { status: 200, json: { b64, format, model } };
    }

    throw new HttpError('Not found', 404);
  } catch (e) {
    if (e instanceof HttpError) return { status: e.status, json: { error: { message: e.message, code: e.code } } };
    return { status: 500, json: { error: { message: e instanceof Error ? e.message : '서버 오류' } } };
  }
}
