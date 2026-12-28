import { HumorTopic } from 'model/humor';
import { humorTopicInfo } from 'lib/utils/humor/topics';

// "오늘의 순서"(설계 15.4, D12). 시안 shared.js 의 섞기를 그대로 옮겼다 — 서버가 그리는 화면과 브라우저가
// 같은 입력(목록 API 의 humors, id 오름차순)과 같은 날짜(한국 시간 YYYY-MM-DD)에 같은 순서를 낸다. 저장하지 않는다.

// FNV-1a 32비트
export const seedHash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

// mulberry32
export const seededRandom = (seed: number): (() => number) => {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// 뒤에서부터 바꾸는 Fisher–Yates. 원본 배열은 그대로 둔다
export const seededShuffle = <T>(items: readonly T[], seed: string): T[] => {
  const a = items.slice();
  const next = seededRandom(seedHash(seed));
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
};

// 'YYYY-MM-DDTHH:mm'(toKstNaive) → 'YYYY-MM-DD'
export const humorDay = (kstNaive: string): string => kstNaive.slice(0, 10);

// 범위(전체 또는 주제 하나)의 그날 순서. 주제는 그 주제의 씨앗으로 섞은 뒤 그 주제를 가진 것만 남긴다
export const scopeOrder = <T extends { topics: HumorTopic[] }>(
  humors: readonly T[],
  day: string,
  topic: HumorTopic | null
): T[] => {
  if (!topic) return seededShuffle(humors, `ph-${day}`);
  const info = humorTopicInfo(topic);
  if (!info) return [];
  return seededShuffle(humors, `ph-one-${info.slug}${day}`).filter((h) =>
    h.topics.includes(topic)
  );
};
