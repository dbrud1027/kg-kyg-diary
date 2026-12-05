import { useEffect, useState } from 'react';
import type { PipelineStage } from '../lib/pipeline';
import { Crayon } from '../components/Crayon';
import { C } from '../components/ui';

const FLAVORS = ['풀 뽑는 중…', '색연필 깎는 중…', '크레파스 고르는 중…', '도장 찍는 중…', '거의 다 그렸어!'];
const STAGE_LABEL: Record<PipelineStage, string> = {
  analyze: '오늘 하루 읽는 중',
  draw: '그림 그리는 중',
  decorate: '일기장 꾸미는 중',
  done: '완성!',
};
const ORDER: PipelineStage[] = ['analyze', 'draw', 'decorate'];

export function GeneratingScreen({ stage }: { stage: PipelineStage; demo: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % FLAVORS.length), 2400);
    return () => clearInterval(t);
  }, []);
  const idx = stage === 'done' ? 3 : ORDER.indexOf(stage);

  return (
    <div className="gen">
      <img src="/images/loading.png" alt="" />
      <h2>{STAGE_LABEL[stage]}</h2>
      <p>{FLAVORS[i]}</p>
      <div className="step-dots">
        {ORDER.map((s, n) => (
          <Crayon key={`${s}-${n <= idx}`} as="span" shape="ellipse" className="step-dot" fill={n < idx ? C.green : n === idx ? C.yellow : undefined} strokeWidth={1.6} seed={n + 5} />
        ))}
      </div>
    </div>
  );
}
