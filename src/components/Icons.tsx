import type { LaborType, MoodType, WeatherIcon as WeatherKey } from '../types';

const L = '#4a3426';

/** 오늘의 마음 날씨 아이콘 */
export function WeatherIcon({ kind, size = 36 }: { kind: WeatherKey; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden strokeLinecap="round" strokeLinejoin="round">
      {kind === 'sunny' && (
        <g>
          {Array.from({ length: 8 }).map((_, i) => (
            <path key={i} d="M24 4 V9" stroke="#f0a33a" strokeWidth="2.6" transform={`rotate(${i * 45} 24 24)`} />
          ))}
          <circle cx="24" cy="24" r="11" fill="#ffd66b" stroke={L} strokeWidth="2.2" />
          <circle cx="20.5" cy="23" r="1.3" fill={L} />
          <circle cx="27.5" cy="23" r="1.3" fill={L} />
          <path d="M21.5 27 q2.5 2.2 5 0" fill="none" stroke={L} strokeWidth="1.8" />
        </g>
      )}
      {kind === 'cloudy' && (
        <g>
          <path d="M12 36 C6 36 4 30 8 27 C6 20 14 16 19 19 C21 12 32 11 35 18 C41 17 46 22 43 28 C47 31 44 36 39 36 Z" fill="#e3e1ea" stroke={L} strokeWidth="2.2" />
          <path d="M19 28 h3 M27 28 h3" stroke={L} strokeWidth="1.8" />
        </g>
      )}
      {kind === 'rainy' && (
        <g>
          <path d="M12 28 C6 28 4 22 8 19 C6 12 14 8 19 11 C21 4 32 3 35 10 C41 9 46 14 43 20 C47 23 44 28 39 28 Z" fill="#cfe3f2" stroke={L} strokeWidth="2.2" />
          <path d="M16 34 l-2 6 M25 34 l-2 6 M34 34 l-2 6" stroke="#5f9fd6" strokeWidth="2.4" />
          <circle cx="20" cy="19" r="1.2" fill={L} />
          <circle cx="28" cy="19" r="1.2" fill={L} />
          <path d="M22 23 q2 -1.6 4 0" fill="none" stroke={L} strokeWidth="1.6" />
        </g>
      )}
      {kind === 'rainbow' && (
        <g fill="none">
          <path d="M6 34 A18 18 0 0 1 42 34" stroke="#f59a9a" strokeWidth="4" />
          <path d="M10.5 34 A13.5 13.5 0 0 1 37.5 34" stroke="#ffd66b" strokeWidth="4" />
          <path d="M15 34 A9 9 0 0 1 33 34" stroke="#9fd3a8" strokeWidth="4" />
          <path d="M19.5 34 A4.5 4.5 0 0 1 28.5 34" stroke="#9cc6ec" strokeWidth="4" />
          <path d="M3 38 C1 34 6 31 9 33 C10 30 15 31 15 34 C17 35 16 38 14 38 Z" fill="#fff" stroke={L} strokeWidth="1.8" />
          <path d="M33 38 C31 34 36 31 39 33 C40 30 45 31 45 34 C47 35 46 38 44 38 Z" fill="#fff" stroke={L} strokeWidth="1.8" />
        </g>
      )}
    </svg>
  );
}

/** Q1 노동 유형 아이콘 */
export function LaborIcon({ kind, size = 40 }: { kind: LaborType; size?: number }) {
  const p = { stroke: L, strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      {kind === 'weeding' && (
        <g>
          <path d="M8 40 H40" {...p} />
          <path d="M14 40 C14 30 10 26 6 24 C12 24 16 28 17 34 C17 24 20 16 24 12 C24 20 22 30 22 40" fill="#b8e0a6" {...p} />
          <path d="M28 40 C28 32 32 26 38 24 C36 30 34 34 34 40" fill="#cfeac0" {...p} />
          <path d="M36 14 C40 10 44 12 44 16" fill="none" {...p} />
        </g>
      )}
      {kind === 'subjugation' && (
        <g>
          <path d="M10 38 L32 16 L38 10 L40 12 L34 18 L12 40 Z" fill="#e8eef5" {...p} />
          <path d="M14 30 L20 36 M9 41 l2 2" {...p} />
          <path d="M33 30 l3 -3 M38 34 l4 -1 M32 38 l1 4" stroke="#f0a33a" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
      {kind === 'payday' && (
        <g>
          <ellipse cx="24" cy="36" rx="14" ry="5" fill="#ffd66b" {...p} />
          <path d="M10 36 V30 M38 36 V30" {...p} />
          <ellipse cx="24" cy="30" rx="14" ry="5" fill="#ffe59a" {...p} />
          <circle cx="24" cy="16" r="9" fill="#ffd66b" {...p} />
          <path d="M20 13 l1.5 6 l2.5 -4 l2.5 4 l1.5 -6" fill="none" {...p} strokeWidth={1.8} />
        </g>
      )}
      {kind === 'rest' && (
        <g>
          <path d="M6 34 C6 26 14 24 24 24 C34 24 42 26 42 34 V40 H6 Z" fill="#cfe0f5" {...p} />
          <circle cx="15" cy="22" r="6" fill="#fff" {...p} />
          <path d="M30 8 h6 l-6 7 h6" fill="none" {...p} strokeWidth={2} />
          <path d="M38 16 h4 l-4 4 h4" fill="none" {...p} strokeWidth={1.8} />
        </g>
      )}
    </svg>
  );
}

/** Q3 멘탈 상태 얼굴 */
export function MoodFace({ kind, size = 44 }: { kind: MoodType; size?: number }) {
  const p = { stroke: L, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <ellipse cx="24" cy="26" rx="19" ry="17" fill={kind === 'blank' ? '#f1efea' : '#fff'} stroke={L} strokeWidth="2.4" />
      <ellipse cx="13" cy="30" rx="3.6" ry="2.2" fill="#f7b3bd" />
      <ellipse cx="35" cy="30" rx="3.6" ry="2.2" fill="#f7b3bd" />
      {kind === 'brave' && (
        <g>
          <path d="M14 19 l5 2 M34 19 l-5 2" {...p} />
          <circle cx="18" cy="25" r="1.9" fill={L} />
          <circle cx="30" cy="25" r="1.9" fill={L} />
          <path d="M20 31 q4 4 8 0 Z" fill="#e8806f" stroke={L} strokeWidth="1.8" />
        </g>
      )}
      {kind === 'teary' && (
        <g>
          <circle cx="18" cy="25" r="2.6" fill={L} />
          <circle cx="30" cy="25" r="2.6" fill={L} />
          <circle cx="18.8" cy="24.2" r="0.9" fill="#fff" />
          <circle cx="30.8" cy="24.2" r="0.9" fill="#fff" />
          <path d="M16 28 q-1 5 0 8" stroke="#7fc1ee" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M32 28 q1 5 0 8" stroke="#7fc1ee" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M21 33 q1.5 -1.6 3 0 q1.5 1.6 3 0" {...p} />
        </g>
      )}
      {kind === 'blank' && (
        <g>
          <circle cx="18" cy="25" r="1.3" fill={L} />
          <circle cx="30" cy="25" r="1.3" fill={L} />
          <path d="M21 32 h6" {...p} />
          <path d="M30 6 C34 2 40 4 39 9 C38 12 34 11 35 8" stroke="#9c98b5" strokeWidth="2" fill="#f4f3ff" strokeLinecap="round" />
        </g>
      )}
      {kind === 'happy' && (
        <g>
          <path d="M15 25 q3 -4 6 0 M27 25 q3 -4 6 0" {...p} />
          <path d="M20 30 q4 5 8 0" {...p} />
          <path d="M40 10 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2 z" fill="#ffd66b" stroke={L} strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}
