// Programmer Humor(/humor) 공개 API 응답(설계 12.1, 서버 /front/v2/dev-humors). JSON 은 snake_case.

export type HumorLang = 'ko' | 'en';

// 주제(설계 11절). 서버는 enum 이름을 그대로 내보낸다. 화면 글자 · 주소의 말은 lib/utils/humor/topics.ts
export type HumorTopic =
  | 'WORK'
  | 'CAREER'
  | 'COMIC'
  | 'KOREA'
  | 'AI'
  | 'GIT'
  | 'DEPLOY'
  | 'QA'
  | 'LANG'
  | 'DB'
  | 'CAT'
  | 'CS'
  | 'UI'
  | 'TOOLS'
  | 'ETC';

// 이미지 속 글자의 언어. KO 면 영어 화면에 나오지 않는다(D18)
export type HumorImageLang = 'KO' | 'EN' | 'NONE';

// 목록의 한 줄(제목 · 작은 그림만). topics 의 첫째가 대표 주제
export interface HumorListItem {
  id: number;
  title: string;
  thumb_url: string;
  image_count: number;
  topics: HumorTopic[];
}

export interface HumorTopicCount {
  topic: HumorTopic;
  count: number;
}

// GET /front/v2/dev-humors?lang= — 공개된 유머 전체(id 오름차순, 웹이 섞는다) + 주제별 건수(15가지 모두)
export interface HumorListResponse {
  total: number;
  topics: HumorTopicCount[];
  humors: HumorListItem[];
}

export interface HumorImage {
  url: string;
  width: number;
  height: number;
}

// GET /front/v2/dev-humors/{id}?lang= — 유머 하나
export interface HumorDetail {
  id: number;
  title: string;
  description: string;
  image_lang: HumorImageLang;
  source_text: string | null;
  topics: HumorTopic[];
  thumb_url: string;
  images: HumorImage[];
  create_date: string;
  update_date: string;
}

// GET /front/v2/dev-humors/sitemap — en 은 영어 화면에도 나오는가
export interface HumorSitemapItem {
  id: number;
  update_date: string;
  en: boolean;
}
