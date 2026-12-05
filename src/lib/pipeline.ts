import type { AppSettings, CharacterId, DiaryAnswers, DiaryEntry } from '../types';
import { analyzeAnswers, buildImagePrompt, friendlyError, generateImage, localAnalysis } from './openai';
import { computeWage, sumWage } from './rewards';

export type PipelineStage = 'analyze' | 'draw' | 'decorate' | 'done';

export interface PipelineOptions {
  settings: AppSettings;
  answers: DiaryAnswers;
  dateKey: string;
  /** 작성 첫 단계에서 고른 캐릭터 */
  characterId: CharacterId;
  others: DiaryEntry[];
  demo: boolean;
  /** 다시 쓰기: 같은 일기(id)를 새 내용으로 덮어쓴다 */
  previous?: DiaryEntry;
  onStage?: (s: PipelineStage) => void;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * 2단계 AI 파이프라인
 *  1) LLM: 한국어 답변 → 테마 JSON + 영어 이미지 프롬프트
 *  2) Image: 고른 캐릭터 + 화풍 프롬프트로 1:1 일러스트 생성
 * 실패해도 일기는 저장될 수 있도록 단계별로 폴백한다.
 */
export async function runDiaryPipeline(o: PipelineOptions): Promise<{ entry: DiaryEntry; warning?: string }> {
  const { characterId } = o;
  let warning: string | undefined;

  o.onStage?.('analyze');
  let analysis;
  if (o.demo) {
    await wait(900);
    analysis = localAnalysis(o.answers);
  } else {
    try {
      analysis = await analyzeAnswers(o.answers, characterId);
    } catch (e) {
      warning = `AI 분석에 실패해서 기본 문장으로 일기를 썼어요. (${friendlyError(e)})`;
      analysis = localAnalysis(o.answers);
    }
  }

  o.onStage?.('draw');
  const finalPrompt = buildImagePrompt(analysis.imagePrompt, characterId);
  let imageDataUrl: string | undefined;
  let imageError: string | undefined;
  if (o.demo) {
    await wait(1200);
  } else {
    try {
      imageDataUrl = await generateImage(o.settings, finalPrompt, characterId);
    } catch (e) {
      imageError = friendlyError(e);
    }
  }

  o.onStage?.('decorate');
  await wait(500);

  const wageItems = computeWage(o.answers, o.dateKey, o.others);
  const now = Date.now();
  const entry: DiaryEntry = {
    id: o.previous?.id ?? `${o.dateKey}-${now.toString(36)}`,
    dateKey: o.dateKey,
    createdAt: o.previous?.createdAt ?? now,
    updatedAt: now,
    answers: o.answers,
    analysis,
    characterId,
    imageDataUrl,
    finalImagePrompt: finalPrompt,
    wage: sumWage(wageItems),
    wageItems,
    source: o.demo ? 'demo' : 'openai',
    imageError,
  };
  o.onStage?.('done');
  return { entry, warning };
}

/** 기존 일기의 그림만 다시 그리기 */
export async function redrawImage(settings: AppSettings, entry: DiaryEntry): Promise<DiaryEntry> {
  const prompt = entry.finalImagePrompt ?? buildImagePrompt(entry.analysis.imagePrompt, entry.characterId);
  const imageDataUrl = await generateImage(settings, prompt, entry.characterId);
  return { ...entry, imageDataUrl, imageUrl: undefined, imageError: undefined, updatedAt: Date.now(), source: 'openai' };
}
