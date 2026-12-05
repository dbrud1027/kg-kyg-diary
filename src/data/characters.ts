import type { CharacterId } from '../types';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  short: string;
  personality: string;
  /** 이미지 프롬프트용 외형 묘사 (고유 IP 명칭은 사용하지 않음) */
  look: string;
  color: string;
}

/**
 * references/ 폴더의 세 친구를 모티브로 한 캐릭터 설정.
 * 이미지 생성 프롬프트에는 기존 작품명/캐릭터명을 쓰지 않고 외형만 묘사합니다.
 */
export const CHARACTERS: CharacterProfile[] = [
  {
    id: 'shiro',
    name: '치이카와',
    short: '소심하지만 성실한 하얀 친구',
    personality: 'timid, earnest and hardworking, easily moved to tears but never gives up',
    look:
      'Chiikawa (the small white bear-like character, the title character of the manga by Nagano "Chiikawa")',
    color: '#ffffff',
  },
  {
    id: 'hachi',
    name: '하치와레',
    short: '긍정왕 하치와레',
    personality: 'cheerful, optimistic and kind, always encouraging friends',
    look:
      'Hachiware (the white cat character with the blue-grey hachiware hair patch from the manga by Nagano "Chiikawa")',
    color: '#7fa3bf',
  },
  {
    id: 'usa',
    name: '우사기',
    short: '에너지 폭발 우사기',
    personality: 'hyper-energetic, chaotic and fearless, shouts with a wide open mouth',
    look:
      'Usagi (the cream-yellow rabbit character from the manga by Nagano "Chiikawa")',
    color: '#f8e3a6',
  },
];

export const characterOf = (id: CharacterId) => CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];

export const pickCharacter = (pref: CharacterId | 'random'): CharacterId => {
  if (pref !== 'random') return pref;
  return CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)].id;
};

/** references/ 그림체 분석 결과를 반영한 공통 화풍 프롬프트 */
export const IMAGE_STYLE = [
  'A picture-diary illustration in the official art style of the manga by Nagano "Chiikawa".',
  'Draw the character EXACTLY faithful to its official design: same face, same eyes, same mouth, same blush with short strokes, same body shape, same colors and same bold dark-brown outline as in the attached official image.',
  'Give the whole picture a soft hand-drawn crayon / colored-pencil texture on paper (grainy strokes and fills), without changing the character design.',
  'Expressions follow the official manga: big teary glossy eyes when crying, happy arc eyes when happy, blank dot eyes when spaced-out, short brows when determined.',
  'Backgrounds and props in the same simple Chiikawa-style drawing: few objects, light pastel colors even at night or in rain, lots of empty space, NO dramatic lighting, NO glow, NO dark shadows, NO painterly or 3D rendering. Cute but realistic everyday slice-of-life mood, a little bittersweet yet warm.',
  'Square 1:1 composition with the character clearly in focus. Only this one character in the picture.',
  'No text, no letters, no numbers, no speech bubbles, no logos, no watermark, no signature.',
].join(' ');
