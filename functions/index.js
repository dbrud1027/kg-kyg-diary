// Firebase Functions (2nd gen) — /api/** 를 처리하는 서버.
// OpenAI 키는 Secret Manager 의 OPENAI_API_KEY 를 사용한다 (kg-kyg-labor-diary 프로젝트).
//   firebase functions:secrets:set OPENAI_API_KEY   ← 이미 있으면 생략
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { handleDiaryApi } from './diaryApi.js';

const OPENAI_API_KEY = defineSecret('OPENAI_API_KEY');

export const api = onRequest(
  { region: 'asia-northeast3', secrets: [OPENAI_API_KEY], timeoutSeconds: 300, memory: '512MiB', maxInstances: 3 },
  async (req, res) => {
    const { status, json } = await handleDiaryApi({
      method: req.method,
      path: req.path,
      body: req.body,
      ip: req.ip ?? 'unknown',
      env: { ...process.env, OPENAI_API_KEY: OPENAI_API_KEY.value() },
    });
    res.status(status).json(json);
  },
);
