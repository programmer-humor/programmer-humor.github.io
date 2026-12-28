import { JSX, useCallback, useEffect, useRef, useState } from 'react';

import { GetStaticPaths, GetStaticProps } from 'next';
import Head from 'next/head';
import { useRouter } from 'next/router';

import { mutate, useSWRConfig } from 'swr';

import { copyText } from 'components/humor/copyText';
import HumorDetailView, {
  HumorDetailContent,
} from 'components/humor/HumorDetailView';
import HumorLayout, {
  HumorToastProvider,
  useHumorToast,
} from 'components/humor/HumorLayout';
import HumorViewer, { HumorViewContent } from 'components/humor/HumorViewer';
import style from 'components/humor/HumorViewer.module.scss';
import { getHumorJson, humorDetailPath } from 'lib/api/humor';
import {
  humorSlugs,
  liveTopicSlugs,
  readHumorDetail,
  readHumorList,
} from 'lib/build/humorStatic';
import { useHumorSession } from 'lib/hooks/useHumorSession';
import { useHumor } from 'lib/hooks/useSWR';
import { buildHumorMeta } from 'lib/seo/humorMeta';
import { serializeJsonLd } from 'lib/seo/jsonLd';
import {
  HUMOR_LANGS,
  humorFullPath,
  humorItemPath,
  HumorRoute,
  humorRoutePath,
  humorTopicPath,
  otherHumorLang,
  pickText,
  readHumorLang,
  readHumorPath,
  readHumorRoute,
  shownInLang,
  switchHumorLangPath,
} from 'lib/utils/humor/lang';
import { humorDay, seededShuffle } from 'lib/utils/humor/order';
import {
  HumorFullModel,
  resolveHumorPage,
  scopeTopicOf,
} from 'lib/utils/humor/page';
import { pickRandomId } from 'lib/utils/humor/queue';
import { humorTopicInfo } from 'lib/utils/humor/topics';
import {
  buildViewerModel,
  HumorViewerModel,
  locateInQueue,
  pickSameTopic,
} from 'lib/utils/humor/view';
import { toKstNaive } from 'lib/utils/timeline/kst';
import {
  HumorDetail,
  HumorLang,
  HumorTopic,
  HumorTopicCount,
} from 'model/humor';

// /humor/{lang} · /humor/{lang}/{id} · /humor/{lang}/{id}/full · /humor/{lang}/topics/{slug} (설계 4절 · 15절).
// 한 페이지로 받는다 — 넘길 때 router.push(shallow)로 주소만 바꾸려면 같은 페이지여야 한다(Next 의 얕은 이동은 페이지를 넘지 못한다).
// 빌드는 그날 순서로 한 장과 그 둘레만 그리고(props 에는 화면에 그릴 것만), 브라우저는 마운트 뒤 목록 전체와 본 기록으로 다시 그린다.

interface HumorPageProps {
  lang: HumorLang;
  /** 빌드한 날(한국 시간). 빌드한 HTML 의 순서만 정한다. 마운트 뒤의 순서는 clientDay 가 정한다(자정을 넘겨도 바꾸지 않는다) */
  day: string;
  route: HumorRoute;
  total: number;
  topics: HumorTopicCount[];
  /** 다른 언어에서 유머가 있는 주제의 slug. 언어 단추가 없는 주제 페이지를 가리키지 않게 한다 */
  otherTopics: string[];
  currentId: number | null;
  detail: HumorDetail | null;
  viewer: HumorViewerModel | null;
  full: HumorFullModel | null;
}

const topicSlugOf = (topic: HumorTopic | null): string | null =>
  topic ? humorTopicInfo(topic)?.slug ?? null : null;

// 브라우저의 오늘(한국 시간). HTML 은 빌드한 날의 것이라, 마운트 전에는 null 로 두어 빌드한 화면을 그대로 그린다
const useClientDay = (): string | null => {
  const [clientDay, setClientDay] = useState<string | null>(null);
  useEffect(() => {
    setClientDay(humorDay(toKstNaive(Date.now())));
  }, []);
  return clientDay;
};

// 정적 HTML 은 ?topic 을 모른다. 마운트 전에 주소를 읽으면 하이드레이션이 어긋나므로 빌드한 화면(fallback)을 쓴다
const useCurrentRoute = (
  lang: HumorLang,
  fallback: HumorRoute,
  mounted: boolean
): HumorRoute => {
  const router = useRouter();
  if (!mounted) return fallback;
  const parsed = readHumorPath(router.asPath);
  return parsed && parsed.lang === lang ? parsed.route : fallback;
};

const HumorHead = ({
  lang,
  route,
  humor,
}: {
  lang: HumorLang;
  route: HumorRoute;
  humor: HumorDetail | null;
}) => {
  const meta = buildHumorMeta(lang, route, humor);
  return (
    <Head>
      <title>{meta.title}</title>
      <meta name="description" content={meta.description} />
      <link rel="canonical" href={meta.canonical} />
      {meta.alternates.map((alt) => (
        <link
          key={alt.hrefLang}
          rel="alternate"
          hrefLang={alt.hrefLang}
          href={alt.href}
        />
      ))}
      <meta property="og:type" content={meta.ogType} />
      <meta property="og:title" content={meta.title} />
      <meta property="og:description" content={meta.description} />
      <meta property="og:url" content={meta.canonical} />
      <meta property="og:locale" content={meta.ogLocale} />
      {meta.ogImage && <meta property="og:image" content={meta.ogImage} />}
      <meta
        name="twitter:card"
        content={meta.ogImage ? 'summary_large_image' : 'summary'}
      />
      <meta name="twitter:title" content={meta.title} />
      <meta name="twitter:description" content={meta.description} />
      {meta.ogImage && <meta name="twitter:image" content={meta.ogImage} />}
      {meta.breadcrumb && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(meta.breadcrumb) }}
        />
      )}
    </Head>
  );
};

const HumorApp = ({
  lang,
  day,
  route: serverRoute,
  total,
  topics,
  otherTopics,
  currentId: serverCurrentId,
  detail: serverDetail,
  viewer: serverViewer,
  full: serverFull,
}: HumorPageProps) => {
  const router = useRouter();
  const clientDay = useClientDay();
  const route = useCurrentRoute(lang, serverRoute, clientDay !== null);
  const session = useHumorSession(lang, clientDay ?? day);
  const { say } = useHumorToast();
  const { cache } = useSWRConfig();

  const isFull = route.kind === 'full';
  const routeId =
    route.kind === 'item' || route.kind === 'full' ? route.id : null;

  // 브라우저의 대기 줄(목록 전체 + 본 기록). 번호가 그 주제에 없으면 전체로 연다(설계 10.1 "주제")
  let scope: HumorTopic | null = isFull ? null : scopeTopicOf(route);
  let queue = clientDay !== null ? session.queueFor(scope) : null;
  let pos = queue && queue.list.length ? locateInQueue(queue, routeId) : -1;
  if (queue && pos < 0 && routeId !== null && scope) {
    scope = null;
    queue = clientDay !== null ? session.queueFor(null) : null;
    pos = queue && queue.list.length ? locateInQueue(queue, routeId) : -1;
  }
  const live = Boolean(queue && pos >= 0);
  const shallow = session.ready;
  const currentId = live && queue ? queue.list[pos].id : serverCurrentId;

  // 아래 전체 목록의 쪽: 유머가 바뀌면 지금 장이 든 쪽으로 돌아간다
  const [indexPage, setIndexPage] = useState<{ id: number; page: number }>();
  const pageFor =
    indexPage && indexPage.id === currentId ? indexPage.page : null;

  const viewer: HumorViewerModel | null =
    live && queue && !isFull
      ? buildViewerModel(queue, pos, session.seen, pageFor)
      : serverViewer;

  let full: HumorFullModel | null = serverFull;
  if (live && queue && isFull) {
    const item = session.humors?.find((h) => h.id === currentId);
    full = {
      prevId: pos > 0 ? queue.list[pos - 1].id : null,
      nextId: pos < queue.list.length - 1 ? queue.list[pos + 1].id : null,
      firstId: queue.list[0].id,
      same:
        item && session.humors
          ? pickSameTopic(
              session.humors,
              item.id,
              item.topics[0],
              seededShuffle
            )
          : [],
    };
  }

  const { humor, isLoading, isError } = useHumor(currentId, lang, serverDetail);
  const listItem =
    currentId !== null
      ? session.humors?.find((h) => h.id === currentId) ?? null
      : null;

  // 화면에 나온 유머는 본 것으로 적는다(대기 줄을 세운 뒤에)
  const { markSeen } = session;
  useEffect(() => {
    if (live && currentId !== null) markSeen(currentId);
  }, [live, currentId, markSeen]);

  // 다음 장의 설명 · 첫 이미지를 미리 받아 둔다
  const nextId = isFull ? full?.nextId ?? null : viewer?.nextId ?? null;
  useEffect(() => {
    if (!live || !nextId) return;
    const key = humorDetailPath(nextId, lang);
    const preloadImage = (detail: HumorDetail | undefined) => {
      const url = detail?.images?.[0]?.url;
      if (url) new Image().src = url;
    };
    const cached = cache.get(key) as HumorDetail | undefined;
    if (cached) {
      preloadImage(cached);
      return;
    }
    getHumorJson<HumorDetail>(key)
      .then((detail) => {
        mutate(key, detail, false);
        preloadImage(detail);
      })
      .catch(() => undefined);
  }, [live, nextId, lang, cache]);

  const hrefFor = useCallback(
    (id: number) =>
      isFull
        ? humorFullPath(lang, id)
        : humorItemPath(lang, id, topicSlugOf(scope)),
    [isFull, lang, scope]
  );

  // 아무거나(머리띠 · 글 칸 · R 키): 범위 안에서 안 본 것, 다 봤으면 아무것이나(지금 것은 뺀다)
  const randomize = useCallback(() => {
    if (!live || !queue) return;
    const id = pickRandomId(queue.list, currentId, session.seen);
    if (id === null) return;
    router.push(hrefFor(id), undefined, { shallow: true });
  }, [live, queue, currentId, session.seen, router, hrefFor]);
  const randomRef = useRef(randomize);
  randomRef.current = randomize;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('input, textarea, select, [contenteditable]')) {
        return;
      }
      if (event.key === 'r' || event.key === 'R' || event.key === 'ㄱ') {
        event.preventDefault();
        randomRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onCopy = useCallback(async () => {
    if (currentId === null) return;
    // 대표 주소: 주제 안에서 보고 있어도 ?topic 없이
    await copyText(
      `${window.location.origin}${humorItemPath(lang, currentId)}`
    );
    say(pickText(lang, '링크가 복사되었습니다', 'Link copied'));
  }, [currentId, lang, say]);

  const onLol = useCallback(() => {
    if (currentId !== null) session.toggleLol(currentId);
  }, [currentId, session]);

  // 상세를 모르는 동안은 false: 한국어에만 있는 유머면 영어 페이지가 없어, 없는 주소 대신 /humor/en/ 을 가리킨다
  const shownInEn = humor ? shownInLang('en', humor.image_lang) : false;
  const langHref: Record<HumorLang, string> = {
    ko:
      lang === 'ko'
        ? humorRoutePath('ko', route)
        : switchHumorLangPath('ko', route, true, otherTopics),
    en:
      lang === 'en'
        ? humorRoutePath('en', route)
        : switchHumorLangPath('en', route, shownInEn, otherTopics),
  };

  // 받는 동안은 목록의 제목 · 작은 그림으로, 못 받으면 틀 안에 "이미지를 불러오지 못했어요"
  const content: HumorViewContent | null = humor
    ? {
        id: humor.id,
        title: humor.title,
        description: humor.description,
        topics: humor.topics,
        source: humor.source_text,
        images: humor.images,
      }
    : listItem
    ? {
        id: listItem.id,
        title: listItem.title,
        description: '',
        topics: listItem.topics,
        source: null,
        images: isError
          ? []
          : [{ url: listItem.thumb_url, width: 0, height: 0 }],
      }
    : null;
  const loading = !humor && isLoading;

  let body: JSX.Element | null = null;
  if (total === 0 || currentId === null) {
    body = (
      <p className={style.empty}>
        {pickText(lang, '아직 올라온 유머가 없어요', 'No memes here yet')}
      </p>
    );
  } else if (content && isFull && full) {
    const detailContent: HumorDetailContent = {
      ...content,
      createDate: humor?.create_date ?? '',
    };
    body = (
      <HumorDetailView
        lang={lang}
        humor={detailContent}
        loading={loading}
        full={full}
        shallow={shallow}
        lolOn={session.lol.has(content.id)}
        onLol={onLol}
        onCopy={onCopy}
        onRandom={randomize}
      />
    );
  } else if (content && viewer) {
    body = (
      <HumorViewer
        lang={lang}
        total={total}
        topics={topics}
        scope={scope}
        model={viewer}
        content={content}
        loading={loading}
        hrefFor={hrefFor}
        topicHref={(slug) => humorTopicPath(lang, slug)}
        zoomHref={humorFullPath(lang, content.id)}
        shallow={shallow}
        lolOn={session.lol.has(content.id)}
        onLol={onLol}
        onCopy={onCopy}
        onRandom={randomize}
        onIndexPage={(page) => setIndexPage({ id: viewer.currentId, page })}
      />
    );
  }

  return (
    <>
      <HumorHead lang={lang} route={route} humor={humor ?? null} />
      <HumorLayout lang={lang} langHref={langHref} onRandom={randomize}>
        {body}
      </HumorLayout>
    </>
  );
};

// 다른 언어 · 다른 날의 빌드로 옮기면(빌드한 props 를 다시 받는다) 대기 줄 · 본 기록을 새로 시작한다
const HumorPage = (props: HumorPageProps) => (
  <HumorToastProvider>
    <HumorApp key={`${props.lang}:${props.day}`} {...props} />
  </HumorToastProvider>
);

export const getStaticPaths: GetStaticPaths = () => ({
  paths: HUMOR_LANGS.flatMap((lang) =>
    humorSlugs(readHumorList(lang)).map((slug) => ({ params: { lang, slug } }))
  ),
  fallback: false,
});

// 머리띠 · 푸터는 HumorLayout 이 그린다(Dev Event 의 Layout · getLayout 을 쓰지 않는다)
export const getStaticProps: GetStaticProps<HumorPageProps> = ({ params }) => {
  const lang = readHumorLang(params?.lang);
  const route = readHumorRoute(params?.slug);
  if (!lang || !route) return { notFound: true };

  const list = readHumorList(lang);
  const day = humorDay(toKstNaive(Date.now()));
  const resolved = resolveHumorPage(list, lang, route, day);
  if (resolved.kind === 'notFound') return { notFound: true };
  if (resolved.kind === 'redirect') {
    // getStaticPaths 는 옮겨 보낼 주소를 만들지 않는다. 여기 오면 버그다
    throw new Error(
      `정적 페이지가 다른 주소로 옮기려 한다: ${humorRoutePath(lang, route)} → ${
        resolved.destination
      }`
    );
  }

  const base = {
    lang,
    day,
    route,
    total: list.humors.length,
    topics: list.topics,
    otherTopics: liveTopicSlugs(readHumorList(otherHumorLang(lang))),
  };
  if (resolved.kind === 'empty') {
    return {
      props: {
        ...base,
        currentId: null,
        detail: null,
        viewer: null,
        full: null,
      },
    };
  }
  return {
    props: {
      ...base,
      currentId: resolved.currentId,
      detail: readHumorDetail(resolved.currentId, lang),
      viewer: resolved.viewer,
      full: resolved.full,
    },
  };
};

export default HumorPage;
