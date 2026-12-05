import { useState } from 'react';
import type { CSSProperties } from 'react';
import { LaborIcon, MoodFace, WeatherIcon } from './Icons';
import { Sticker } from './Stickers';
import type { StickerKind } from '../data/themes';
import type { LaborType, MoodType, WeatherIcon as WeatherKey } from '../types';

/**
 * GPT로 생성한 크레파스 손그림 아이콘/스티커 (public/images/ui/*.png).
 * 파일이 없으면 기본 SVG 아이콘으로 대체한다.
 */
export type ArtName =
  | `labor-${LaborType}`
  | `weather-${WeatherKey}`
  | `mood-${MoodType}`
  | 'coin'
  | 'pencil'
  | 'gear'
  | 'medal'
  | 'nav-home'
  | 'nav-calendar'
  | 'nav-book'
  | 'nav-me'
  | 'share'
  | 'crayon'
  | 'eraser'
  | 'save'
  | 'camera'
  | StickerArt;

export type StickerArt =
  | 'st-star'
  | 'st-onigiri'
  | 'st-flexarm'
  | 'st-heart'
  | 'st-flower'
  | 'st-pudding'
  | 'st-raindrop'
  | 'st-umbrella'
  | 'st-tissue'
  | 'st-soul'
  | 'st-spiral'
  | 'st-teacup';

const STICKER_FALLBACK: Record<StickerArt, StickerKind> = {
  'st-star': 'star',
  'st-onigiri': 'onigiri',
  'st-flexarm': 'flexArm',
  'st-heart': 'heart',
  'st-flower': 'flower',
  'st-pudding': 'pudding',
  'st-raindrop': 'raindrop',
  'st-umbrella': 'umbrella',
  'st-tissue': 'tissue',
  'st-soul': 'soul',
  'st-spiral': 'spiral',
  'st-teacup': 'teacup',
};

function Fallback({ name, size }: { name: ArtName; size: number }) {
  if (name.startsWith('labor-')) return <LaborIcon kind={name.slice(6) as LaborType} size={size} />;
  if (name.startsWith('weather-')) return <WeatherIcon kind={name.slice(8) as WeatherKey} size={size} />;
  if (name.startsWith('mood-')) return <MoodFace kind={name.slice(5) as MoodType} size={size} />;
  if (name.startsWith('st-')) return <Sticker kind={STICKER_FALLBACK[name as StickerArt]} size={size} />;
  return <span style={{ display: 'inline-block', width: size, height: size }} />;
}

type Props = { name: ArtName; size?: number; className?: string; style?: CSSProperties; alt?: string };

export function Art({ name, size = 40, className = '', style, alt = '' }: Props) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className={`art ${className}`} style={{ width: size, height: size, ...style }}>
        <Fallback name={name} size={size} />
      </span>
    );
  }
  return (
    <img
      className={`art ${className}`}
      src={`/images/ui/${name}.png`}
      width={size}
      height={size}
      alt={alt}
      draggable={false}
      style={style}
      onError={() => setFailed(true)}
    />
  );
}

/** 달력 스티커: 그림 이름이면 Art, '/images/…' 경로면 그 이미지(캐릭터 스티커) */
export function DecoSticker({ value, size = 50 }: { value: string; size?: number }) {
  if (value.startsWith('/')) return <img className="art deco-img" src={value} width={size} height={size} alt="" draggable={false} />;
  return <Art name={value as ArtName} size={size} />;
}
