import { HumorLang } from 'model/humor';
import { humorTopicBySlug } from 'lib/utils/humor/topics';

// Programmer Humor 의 주소와 언어(설계 4절 · 15.2).
// 진입점은 / 이고, 유머 화면은 /humor/ko/ | /humor/en/ 아래에 있다. 화면의 언어는 주소의 언어만 본다. 모든 주소는 / 로 끝난다.

export const HUMOR_PATH = '/humor';
export const HUMOR_ENTRY_PATH = '/';
export const HUMOR_LANGS: readonly HumorLang[] = ['ko', 'en'];

export const readHumorLang = (value: unknown): HumorLang | null =>
  value === 'ko' || value === 'en' ? value : null;

export const otherHumorLang = (lang: HumorLang): HumorLang =>
  lang === 'ko' ? 'en' : 'ko';

// 화면 문구 한 쌍에서 지금 언어의 것
export const pickText = (lang: HumorLang, ko: string, en: string): string =>
  lang === 'ko' ? ko : en;

export const humorHomePath = (lang: HumorLang): string =>
  `${HUMOR_PATH}/${lang}/`;

export const humorTopicPath = (lang: HumorLang, slug: string): string =>
  `${HUMOR_PATH}/${lang}/topics/${slug}/`;

// 넘겨 보기 · 유머 하나. 주제 안에서 넘길 때만 ?topic 을 붙인다(대표 주소는 언제나 ?topic 없는 것)
export const humorItemPath = (
  lang: HumorLang,
  id: number,
  topicSlug?: string | null
): string =>
  `${HUMOR_PATH}/${lang}/${id}/${
    topicSlug ? `?topic=${encodeURIComponent(topicSlug)}` : ''
  }`;

export const humorFullPath = (lang: HumorLang, id: number): string =>
  `${HUMOR_PATH}/${lang}/${id}/full/`;

// /humor/{lang} 아래 주소가 가리키는 화면. topic 은 주소의 말(slug)
export type HumorRoute =
  | { kind: 'home' }
  | { kind: 'topic'; topic: string }
  | { kind: 'item'; id: number; topic: string | null }
  | { kind: 'full'; id: number };

const ID_PATTERN = /^[1-9]\d{0,15}$/;

export const readHumorId = (value: unknown): number | null => {
  if (typeof value !== 'string' || !ID_PATTERN.test(value)) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) ? n : null;
};

const first = (value: unknown): unknown =>
  Array.isArray(value) ? value[0] : value;

// pages/humor/[lang]/[[...slug]] 의 slug 조각과 ?topic 으로 화면을 정한다. 모르는 모양 · 없는 주제는 null(404).
// ?topic 이 모르는 말이면 버린다(전체로 연다)
export const readHumorRoute = (
  slug: unknown,
  topicQuery?: unknown
): HumorRoute | null => {
  const parts = slug === undefined ? [] : Array.isArray(slug) ? slug : [slug];
  if (parts.some((p) => typeof p !== 'string')) return null;
  if (parts.length === 0) return { kind: 'home' };
  if (parts[0] === 'topics') {
    if (parts.length !== 2) return null;
    const info = humorTopicBySlug(parts[1]);
    return info ? { kind: 'topic', topic: info.slug } : null;
  }
  const id = readHumorId(parts[0]);
  if (id === null) return null;
  if (parts.length === 1) {
    const info = humorTopicBySlug(first(topicQuery));
    return { kind: 'item', id, topic: info ? info.slug : null };
  }
  if (parts.length === 2 && parts[1] === 'full') return { kind: 'full', id };
  return null;
};

// 브라우저의 주소(asPath)에서 언어와 화면을 읽는다. 유머 주소가 아니면 null
export const readHumorPath = (
  asPath: string
): { lang: HumorLang; route: HumorRoute } | null => {
  const [path, query = ''] = asPath.split('#')[0].split('?');
  const parts = path.split('/').filter(Boolean);
  if (parts[0] !== 'humor') return null;
  const lang = readHumorLang(parts[1]);
  if (!lang) return null;
  const topic = new URLSearchParams(query).get('topic');
  const route = readHumorRoute(parts.slice(2), topic ?? undefined);
  return route ? { lang, route } : null;
};

// 404 화면의 언어. 주소가 /humor/en 아래면 영어, 그 밖에는 한국어
export const errorPageLang = (pathname: string): HumorLang => {
  const parts = pathname.split('/').filter(Boolean);
  return parts[0] === 'humor' && parts[1] === 'en' ? 'en' : 'ko';
};

export const humorRoutePath = (lang: HumorLang, route: HumorRoute): string => {
  switch (route.kind) {
    case 'home':
      return humorHomePath(lang);
    case 'topic':
      return humorTopicPath(lang, route.topic);
    case 'item':
      return humorItemPath(lang, route.id, route.topic);
    case 'full':
      return humorFullPath(lang, route.id);
  }
};

// 언어 단추: 같은 화면의 다른 언어 주소(설계 10.3 · 10.4).
// 유머 하나 · 크게 보기는 그 유머가 다른 언어에도 나올 때만 같은 주소, 아니면 그 언어의 첫 화면.
// 주제는 그 언어에 유머가 있는 주제(targetTopics, slug)일 때만 같은 주소, 아니면 그 페이지가 없으므로(404) 그 언어의 첫 화면
export const switchHumorLangPath = (
  target: HumorLang,
  route: HumorRoute,
  shownInTarget: boolean,
  targetTopics: readonly string[]
): string => {
  if ((route.kind === 'item' || route.kind === 'full') && !shownInTarget) {
    return humorHomePath(target);
  }
  if (route.kind === 'topic' && !targetTopics.includes(route.topic)) {
    return humorHomePath(target);
  }
  return humorRoutePath(target, route);
};

// 한국어 화면에는 모두, 영어 화면에는 이미지 속 글자가 한국어가 아닌 것만 나온다(D18)
export const shownInLang = (lang: HumorLang, imageLang: string): boolean =>
  lang === 'ko' || imageLang !== 'KO';
