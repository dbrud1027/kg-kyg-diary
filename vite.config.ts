import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { handleDiaryApi } from './functions/diaryApi.js';

/**
 * 로컬 개발용 /api 서버. .env.local 의 OPENAI_API_KEY 를 요청마다 다시 읽으므로
 * 키를 넣거나 바꾸면 서버를 껐다 켜지 않아도 바로 반영된다. (VITE_ 접두어가 없어 브라우저로 노출되지 않음)
 */
function diaryApi(): Plugin {
  const attach = (server: { middlewares: { use: (path: string, fn: (req: any, res: any) => void) => void } }, root: string) =>
    server.middlewares.use('/api', async (req, res) => {
      let raw = '';
      for await (const chunk of req) raw += chunk;
      let body: unknown = null;
      try {
        body = raw ? JSON.parse(raw) : null;
      } catch {
        /* noop */
      }
      const env = { ...process.env, ...loadEnv('development', root, '') };
      const { status, json } = await handleDiaryApi({
        method: req.method ?? 'GET',
        path: `/api${(req.url ?? '/').split('?')[0]}`,
        body,
        ip: req.socket?.remoteAddress ?? 'local',
        env,
      });
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(json));
    });
  return {
    name: 'diary-api',
    configureServer(server) {
      attach(server, server.config.root);
    },
    configurePreviewServer(server) {
      attach(server, server.config.root);
    },
  };
}

export default defineConfig({
  plugins: [react(), diaryApi()],
  server: { port: 5173, host: true },
  build: {
    // 한글 폰트 서브셋(woff/woff2)은 base64로 CSS에 인라인하지 않는다 (CSS 비대화 방지)
    assetsInlineLimit: (file) => (/\.(woff2?|ttf)$/.test(file) ? false : undefined),
    // firebase 청크는 Firebase 설정 시에만 동적 로드됨
    chunkSizeWarningLimit: 700,
  },
});
