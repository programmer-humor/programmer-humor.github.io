import Head from 'next/head';

import HumorLogo from 'components/humor/HumorLogo';
import { buildHumorMeta, HUMOR_HOME_DESCRIPTION } from 'lib/seo/humorMeta';
import { SITE_URL } from 'lib/seo/site';

import style from './HumorEntry.module.scss';

// 들머리(/ · /humor/). 방문자는 _document 의 스크립트가 언어에 맞는 첫 화면으로 넘기고,
// 여기 그린 것은 넘어가지 못한 방문자와 검색 로봇이 본다.
// 검색 엔진에게 들머리는 영어 첫 화면의 별칭이다: 한국어 설정이 아닌 로봇은 스크립트를 따라 /humor/en/ 으로 가므로
// canonical · hreflang 도 영어 첫 화면의 것을 그대로 낸다. 스스로를 대표 주소라 하면 두 언어 첫 화면이 / 의 중복으로 묶인다

const TITLE = 'Programmer Humor';
const DESCRIPTION = HUMOR_HOME_DESCRIPTION.ko;
// 공유 미리보기는 들머리의 제목 · 설명 · 표지를 쓰도록 og:url 은 들머리 주소로 둔다
const URL = `${SITE_URL}/`;
const { canonical: CANONICAL, alternates: ALTERNATES } = buildHumorMeta(
  'en',
  { kind: 'home' },
  null
);

const HumorEntry = () => (
  <>
    <Head>
      <title>{TITLE}</title>
      <meta name="description" content={DESCRIPTION} />
      <link rel="canonical" href={CANONICAL} />
      {ALTERNATES.map((alt) => (
        <link
          key={alt.hrefLang}
          rel="alternate"
          hrefLang={alt.hrefLang}
          href={alt.href}
        />
      ))}
      <meta property="og:type" content="website" />
      <meta property="og:title" content={TITLE} />
      <meta property="og:description" content={DESCRIPTION} />
      <meta property="og:url" content={URL} />
      <meta property="og:image" content={`${SITE_URL}/static/cover.jpg`} />
      <meta name="twitter:card" content="summary_large_image" />
    </Head>
    <main className={style.wrap}>
      <h1 className={style.title}>
        <HumorLogo className={style.logo} />
      </h1>
      <nav className={style.links}>
        <a href="/humor/ko/">한국어</a>
        <a href="/humor/en/" lang="en">
          English
        </a>
      </nav>
    </main>
  </>
);

export default HumorEntry;
