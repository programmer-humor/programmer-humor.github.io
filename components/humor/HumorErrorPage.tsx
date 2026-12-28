import React from 'react';

import Head from 'next/head';

import HumorLayout from 'components/humor/HumorLayout';
import { humorHomePath, pickText } from 'lib/utils/humor/lang';
import { HumorLang } from 'model/humor';

import style from './HumorError.module.scss';

// 유머 화면의 404 · 503(설계 10.5). 상태 코드와 언어는 pages/404 가 넘긴다.
// 404 문서에는 자동 광고 스크립트가 없어서, 여기서 나가는 링크는 화면 안 이동을 하지 않고 문서를 새로 받는다
const HumorErrorPage = ({
  statusCode,
  lang,
}: {
  statusCode: 404 | 503;
  lang: HumorLang;
}) => {
  const unavailable = statusCode === 503;
  const title = unavailable
    ? pickText(lang, '잠깐 불러오지 못했어요', 'Couldn’t load this right now')
    : pickText(lang, '찾는 유머가 없어요', 'We couldn’t find that one');
  const sub = unavailable
    ? pickText(
        lang,
        '잠시 뒤에 다시 시도해 주세요.',
        'Please try again in a moment.'
      )
    : pickText(
        lang,
        '지워졌거나 주소가 바뀌었을 수 있어요.',
        'It may have been removed, or the address changed.'
      );

  return (
    <>
      <Head>
        <title>{`${title} — Programmer Humor`}</title>
        <meta name="robots" content="noindex" />
      </Head>
      <HumorLayout
        lang={lang}
        langHref={{ ko: humorHomePath('ko'), en: humorHomePath('en') }}
        loadNewDocument
      >
        <div className={style.wrap}>
          <p className={style.code}>{statusCode}</p>
          <h1 className={style.title}>{title}</h1>
          <p className={style.sub}>{sub}</p>
          {unavailable ? (
            <button
              type="button"
              className={style.button}
              onClick={() => window.location.reload()}
            >
              {pickText(lang, '다시 시도', 'Try again')}
            </button>
          ) : (
            <a href={humorHomePath(lang)} className={style.button}>
              {pickText(lang, '첫 화면으로', 'Back to the start')}
            </a>
          )}
        </div>
      </HumorLayout>
    </>
  );
};

export default HumorErrorPage;
