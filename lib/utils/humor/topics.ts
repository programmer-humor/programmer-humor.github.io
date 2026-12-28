import { HumorLang, HumorTopic } from 'model/humor';

// 주제 15가지(설계 11절). 순서는 이 표의 순서이고 왼쪽 목록 · 칩이 이 순서를 따른다.
// 주제를 더하거나 이름을 바꾸려면 서버 enum(DevHumorTopic) · 어드민 · 스킬 설명서도 함께 고친다
export interface HumorTopicInfo {
  topic: HumorTopic;
  slug: string;
  ko: string;
  en: string;
}

export const HUMOR_TOPICS: readonly HumorTopicInfo[] = [
  { topic: 'WORK', slug: 'work', ko: '직장 생활', en: 'Work life' },
  { topic: 'CAREER', slug: 'career', ko: '커리어', en: 'Career' },
  { topic: 'COMIC', slug: 'comic', ko: '만화', en: 'Comics' },
  { topic: 'KOREA', slug: 'korea', ko: '한국 한정', en: 'Only in Korea' },
  { topic: 'AI', slug: 'ai', ko: 'AI', en: 'AI' },
  { topic: 'GIT', slug: 'git', ko: 'Git', en: 'Git' },
  { topic: 'DEPLOY', slug: 'deploy', ko: '배포', en: 'Shipping' },
  { topic: 'QA', slug: 'qa', ko: 'QA·테스트', en: 'QA & testing' },
  { topic: 'LANG', slug: 'lang', ko: '언어 전쟁', en: 'Language wars' },
  { topic: 'DB', slug: 'db', ko: 'SQL·DB', en: 'SQL & DB' },
  { topic: 'CAT', slug: 'cat', ko: '고양이', en: 'Cats' },
  { topic: 'CS', slug: 'cs', ko: 'CS 지식', en: 'CS brain' },
  { topic: 'UI', slug: 'ui', ko: 'UI·옛 화면', en: 'UI & nostalgia' },
  { topic: 'TOOLS', slug: 'tools', ko: '도구', en: 'Tools' },
  { topic: 'ETC', slug: 'etc', ko: '기타', en: 'Other' },
];

const BY_TOPIC = new Map(HUMOR_TOPICS.map((t) => [t.topic, t]));
const BY_SLUG = new Map(HUMOR_TOPICS.map((t) => [t.slug, t]));

export const humorTopicInfo = (topic: unknown): HumorTopicInfo | null =>
  (typeof topic === 'string' && BY_TOPIC.get(topic as HumorTopic)) || null;

// 주소의 말(소문자) → 주제. 모르는 말 · 대문자는 null
export const humorTopicBySlug = (slug: unknown): HumorTopicInfo | null =>
  (typeof slug === 'string' && BY_SLUG.get(slug)) || null;

export const humorTopicName = (topic: HumorTopic, lang: HumorLang): string => {
  const info = BY_TOPIC.get(topic);
  return info ? info[lang] : topic;
};

// 응답의 주제 배열에서 아는 값만 순서대로(겹치면 한 번)
export const readHumorTopics = (value: unknown): HumorTopic[] => {
  if (!Array.isArray(value)) return [];
  const out: HumorTopic[] = [];
  for (const v of value) {
    const info = humorTopicInfo(v);
    if (info && !out.includes(info.topic)) out.push(info.topic);
  }
  return out;
};

// 왼쪽 목록에 그릴 주제: 표의 순서대로, 건수가 0 이면 뺀다(설계 11절 · 10.4)
export const visibleTopicCounts = (
  counts: { topic: HumorTopic; count: number }[]
): { info: HumorTopicInfo; count: number }[] => {
  const byTopic = new Map(counts.map((c) => [c.topic, c.count]));
  return HUMOR_TOPICS.map((info) => ({
    info,
    count: byTopic.get(info.topic) || 0,
  })).filter((row) => row.count > 0);
};
