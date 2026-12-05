import { toPng } from 'html-to-image';

const PLACEHOLDER = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
const fontCache = new Map<string, string>();

/** unicode-range 문자열 → [start, end][] */
function parseRanges(range: string): [number, number][] {
  return range.split(',').map((part) => {
    const p = part.trim().replace(/^U\+/i, '');
    if (p.includes('-')) {
      const [a, b] = p.split('-');
      return [parseInt(a, 16), parseInt(b, 16)];
    }
    if (p.includes('?')) return [parseInt(p.replace(/\?/g, '0'), 16), parseInt(p.replace(/\?/g, 'F'), 16)];
    const v = parseInt(p, 16);
    return [v, v];
  });
}

async function toDataUrl(url: string) {
  const cached = fontCache.get(url);
  if (cached) return cached;
  const blob = await (await fetch(url)).blob();
  const data = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
  fontCache.set(url, data);
  return data;
}

/**
 * 한글 웹폰트는 유니코드 구간별로 100여 개 파일로 쪼개져 있어서
 * 전부 임베드하면 수 MB가 된다. 일기장에 실제로 쓰인 글자가 포함된 조각만 골라 임베드한다.
 */
async function buildFontCss(node: HTMLElement) {
  const text = (node.textContent ?? '') + '0123456789';
  const codes = new Set(Array.from(text, (c) => c.codePointAt(0)!));
  const rules: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let list: CSSRuleList;
    try {
      list = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of Array.from(list)) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const style = rule.style;
      const family = style.getPropertyValue('font-family');
      if (!/Gamja Flower|Gowun Dodum|Jua|Nanum Pen Script|Poor Story/i.test(family)) continue;
      const range = style.getPropertyValue('unicode-range');
      if (range) {
        const ranges = parseRanges(range);
        let hit = false;
        for (const c of codes) {
          if (ranges.some(([a, b]) => c >= a && c <= b)) {
            hit = true;
            break;
          }
        }
        if (!hit) continue;
      }
      const src = style.getPropertyValue('src');
      const m = src.match(/url\(["']?([^"')]+\.woff2)["']?\)/);
      if (!m) continue;
      const url = new URL(m[1], sheet.href ?? location.href).href;
      try {
        const data = await toDataUrl(url);
        rules.push(
          `@font-face{font-family:${family};font-style:${style.getPropertyValue('font-style') || 'normal'};font-weight:${
            style.getPropertyValue('font-weight') || '400'
          };src:url(${data}) format('woff2');${range ? `unicode-range:${range};` : ''}}`,
        );
      } catch {
        /* 폰트 하나 실패해도 계속 */
      }
    }
  }
  return rules.join('\n');
}

async function capture(node: HTMLElement, backgroundColor?: string) {
  await document.fonts.ready;
  const opts = {
    backgroundColor,
    pixelRatio: 2,
    fontEmbedCSS: await buildFontCss(node),
    imagePlaceholder: PLACEHOLDER,
    filter: (n: Node) => !(n instanceof HTMLElement && n.dataset.noCapture === 'true'),
  };
  // Safari에서 첫 렌더에 이미지가 빠지는 문제 대응: 한 번 미리 렌더
  await toPng(node, opts).catch(() => undefined);
  return toPng(node, opts);
}

function triggerDownload(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function renderDiaryPng(node: HTMLElement, backgroundColor?: string) {
  return capture(node, backgroundColor);
}

export async function downloadDiaryImage(node: HTMLElement, filename: string, backgroundColor?: string) {
  const dataUrl = await capture(node, backgroundColor);
  triggerDownload(dataUrl, filename);
  return dataUrl;
}

export async function shareDiaryImage(
  node: HTMLElement,
  backgroundColor: string,
  filename: string,
  title: string,
  text: string,
) {
  const dataUrl = await capture(node, backgroundColor);
  const blob = await (await fetch(dataUrl)).blob();
  const file = new File([blob], filename, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    await nav.share({ files: [file], title, text });
    return 'shared' as const;
  }
  // 공유 미지원 브라우저(데스크톱 등): 이미지 다운로드 + 문구 복사
  triggerDownload(dataUrl, filename);
  await navigator.clipboard?.writeText(`${title}\n${text}`).catch(() => undefined);
  return 'downloaded' as const;
}
