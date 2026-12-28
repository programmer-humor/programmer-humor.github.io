import Head from 'next/head';

import HumorLogo from 'components/humor/HumorLogo';
import { HUMOR_HOME_DESCRIPTION } from 'lib/seo/humorMeta';
import { SITE_URL } from 'lib/seo/site';

import style from './HumorEntry.module.scss';

// 들머리(/ · /humor/). 방문자는 _document 의 스크립트가 언어에 맞는 첫 화면으로 넘기고,
// 여기 그린 것은 넘어가지 못한 방문자와 검색 로봇이 본다. 두 주소의 대표 주소는 / 하나다

const TITLE = 'Programmer Humor';
const DESCRIPTION = HUMOR_HOME_DESCRIPTION.ko;
const URL = `${SITE_URL}/`;

const HumorEntry = () => (
  <>
    <Head>
      <title>{TITLE}</title>
      <meta name="description" content={DESCRIPTION} />
      <link rel="canonical" href={URL} />
      <link rel="alternate" hrefLang="ko" href={`${SITE_URL}/humor/ko/`} />
      <link rel="alternate" hrefLang="en" href={`${SITE_URL}/humor/en/`} />
      <link rel="alternate" hrefLang="x-default" href={URL} />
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
