import {
  humorHomePath,
  humorItemPath,
  HumorRoute,
  humorTopicPath,
  shownInLang,
} from 'lib/utils/humor/lang';
import {
  humorTopicBySlug,
  humorTopicInfo,
  humorTopicName,
} from 'lib/utils/humor/topics';
import { SITE_URL } from 'lib/seo/site';
import { HumorDetail, HumorLang } from 'model/humor';

// Programmer Humor 검색 노출(설계 15.6). 제목 · 설명 · canonical · hreflang · og · 빵 부스러기.
// canonical: 유머 하나는 /humor/{lang}/{id}/ — 크게 보기(/full)와 ?topic= 주소도 이것을 가리킨다. 첫 화면 · 주제는 자기 자신.
// hreflang: 두 언어에 다 나오는 유머(이미지 속 글자가 한국어가 아닌 것)와 첫 화면에만. x-default 는 영어 주소.
// 들머리(/)는 영어 첫 화면의 별칭이라 x-default 로 쓰지 않는다: 넘기기만 하는 주소를 가리키면 검색 엔진이 첫 화면들을 / 의 중복으로 묶는다

export const HUMOR_SITE_NAME = 'Programmer Humor';

export const humorUrl = (path: string): string => `${SITE_URL}${path}`;

export const HUMOR_HOME_TITLE: Record<HumorLang, string> = {
  ko: 'Programmer Humor — 개발자 유머 모음',
  en: 'Programmer Humor — programmer memes, explained',
};

export const HUMOR_HOME_DESCRIPTION: Record<HumorLang, string> = {
  ko: '개발자라서 웃긴 짤을 만나보세요. 매일 순서를 바꿔 한 장씩 넘겨 보고, 왜 웃긴지 설명도 함께 읽을 수 있어요.',
  en: 'Discover memes only developers find funny. Flip through one at a time in a fresh order every day, with a short note on why each one is funny.',
};

export const HUMOR_DESCRIPTION_MAX = 150;

const clip = (text: string, max: number): string => {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trim()}…` : flat;
};

export interface HumorAlternate {
  hrefLang: 'ko' | 'en' | 'x-default';
  href: string;
}

export interface HumorMeta {
  title: string;
  description: string;
  canonical: string;
  ogImage: string | null;
  ogLocale: 'ko_KR' | 'en_US';
  ogType: 'website' | 'article';
  alternates: HumorAlternate[];
  breadcrumb: Record<string, unknown> | null;
}

interface BreadcrumbStep {
  name: string;
  url: string;
}

export const buildHumorBreadcrumbJsonLd = (
  steps: BreadcrumbStep[]
): Record<string, unknown> => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: steps.map((step, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: step.name,
    item: step.url,
  })),
});

export const humorTopicTitle = (lang: HumorLang, name: string): string =>
  lang === 'ko'
    ? `${name} 유머 — ${HUMOR_SITE_NAME}`
    : `${name} memes — ${HUMOR_SITE_NAME}`;

// humor 는 지금 화면에 그린 유머(첫 화면 · 주제 화면은 그 범위의 첫 장). og:image 로 쓴다
export const buildHumorMeta = (
  lang: HumorLang,
  route: HumorRoute,
  humor: Pick<
    HumorDetail,
    'id' | 'title' | 'description' | 'image_lang' | 'images' | 'topics'
  > | null
): HumorMeta => {
  const ogLocale = lang === 'ko' ? 'ko_KR' : 'en_US';
  const ogImage = humor?.images?.[0]?.url || null;
  const home = { name: HUMOR_SITE_NAME, url: humorUrl(humorHomePath(lang)) };

  if (route.kind === 'item' || route.kind === 'full') {
    const id = route.id;
    const canonical = humorUrl(humorItemPath(lang, id));
    const both = humor ? shownInLang('en', humor.image_lang) : false;
    const primary = humor?.topics?.[0];
    const steps: BreadcrumbStep[] = [home];
    if (primary) {
      const info = humorTopicInfo(primary);
      if (info) {
        steps.push({
          name: humorTopicName(info.topic, lang),
          url: humorUrl(humorTopicPath(lang, info.slug)),
        });
      }
    }
    if (humor) steps.push({ name: humor.title, url: canonical });
    return {
      title: humor ? `${humor.title} — ${HUMOR_SITE_NAME}` : HUMOR_SITE_NAME,
      description: humor?.description
        ? clip(humor.description, HUMOR_DESCRIPTION_MAX)
        : HUMOR_HOME_DESCRIPTION[lang],
      canonical,
      ogImage,
      ogLocale,
      ogType: 'article',
      alternates: both
        ? [
            { hrefLang: 'ko', href: humorUrl(humorItemPath('ko', id)) },
            { hrefLang: 'en', href: humorUrl(humorItemPath('en', id)) },
            { hrefLang: 'x-default', href: humorUrl(humorItemPath('en', id)) },
          ]
        : [],
      breadcrumb: buildHumorBreadcrumbJsonLd(steps),
    };
  }

  if (route.kind === 'topic') {
    const info = humorTopicBySlug(route.topic);
    const name = info ? humorTopicName(info.topic, lang) : route.topic;
    const canonical = humorUrl(humorTopicPath(lang, route.topic));
    return {
      title: humorTopicTitle(lang, name),
      description: HUMOR_HOME_DESCRIPTION[lang],
      canonical,
      ogImage,
      ogLocale,
      ogType: 'website',
      alternates: [],
      breadcrumb: buildHumorBreadcrumbJsonLd([home, { name, url: canonical }]),
    };
  }

  return {
    title: HUMOR_HOME_TITLE[lang],
    description: HUMOR_HOME_DESCRIPTION[lang],
    canonical: home.url,
    ogImage,
    ogLocale,
    ogType: 'website',
    alternates: [
      { hrefLang: 'ko', href: humorUrl(humorHomePath('ko')) },
      { hrefLang: 'en', href: humorUrl(humorHomePath('en')) },
      { hrefLang: 'x-default', href: humorUrl(humorHomePath('en')) },
    ],
    breadcrumb: null,
  };
};
