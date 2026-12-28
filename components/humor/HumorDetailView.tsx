import React, { useState } from 'react';
import classNames from 'classnames/bind';

import Link from 'next/link';

import HumorRail from 'components/humor/HumorRail';
import { LeftIcon, LinkIcon, RightIcon } from 'components/humor/icons';
import { lolLabel } from 'components/humor/Pane';
import { humorAddedLabel } from 'lib/utils/humor/format';
import {
  humorFullPath,
  humorHomePath,
  humorTopicPath,
  pickText,
} from 'lib/utils/humor/lang';
import { HumorFullModel } from 'lib/utils/humor/page';
import { imageAlt, stageKind } from 'lib/utils/humor/stage';
import { humorTopicInfo, humorTopicName } from 'lib/utils/humor/topics';
import { HumorImage, HumorLang, HumorTopic } from 'model/humor';

import shared from './HumorShared.module.scss';
import style from './HumorDetail.module.scss';

const cx = classNames.bind(style);
const sx = classNames.bind(shared);

// 크게 보기 /humor/{lang}/{id}/full (설계 10.2, 시안 ph-base.js 의 detail): 이미지를 크게(여러 장이면 모두 차례로) ·
// 제목 · 올라온 날 · 설명 · 주제 · 출처 · 웃겼어요 · 링크 복사 · 이전/아무거나/다음(전체 범위) · 같은 주제 카드 줄

export interface HumorDetailContent {
  id: number;
  title: string;
  description: string;
  topics: HumorTopic[];
  source: string | null;
  images: HumorImage[];
  createDate: string;
}

interface HumorDetailViewProps {
  lang: HumorLang;
  humor: HumorDetailContent;
  loading: boolean;
  full: HumorFullModel;
  shallow: boolean;
  lolOn: boolean;
  onLol: () => void;
  onCopy: () => void;
  onRandom: () => void;
}

const SHOT_MAX = 716;
const SHOT_SMALL_PAD = 112;

const Shot = ({
  image,
  alt,
  index,
  count,
  lang,
  lazy,
}: {
  image: HumorImage;
  alt: string;
  index: number;
  count: number;
  lang: HumorLang;
  lazy: boolean;
}) => {
  const [failed, setFailed] = useState(false);
  const known = image.width > 0;
  const small = known && stageKind(image).small;
  const width = known
    ? Math.min(Math.round(image.width * 1.5), SHOT_MAX) +
      (small ? SHOT_SMALL_PAD : 0)
    : undefined;
  return (
    <div
      className={cx('shot', { 'is-small': small })}
      style={width ? { width } : undefined}
    >
      {failed ? (
        <p className={cx('shot__error')}>
          {pickText(
            lang,
            '이미지를 불러오지 못했어요',
            'Couldn’t load the image'
          )}
        </p>
      ) : (
        <img
          src={image.url}
          width={image.width || undefined}
          height={image.height || undefined}
          alt={alt}
          loading={lazy ? 'lazy' : undefined}
          onError={() => setFailed(true)}
        />
      )}
      {count > 1 && (
        <i>
          {index + 1} / {count}
        </i>
      )}
    </div>
  );
};

const HumorDetailView = ({
  lang,
  humor,
  loading,
  full,
  shallow,
  lolOn,
  onLol,
  onCopy,
  onRandom,
}: HumorDetailViewProps) => {
  const primary = humor.topics[0];
  const primaryInfo = primary ? humorTopicInfo(primary) : null;
  const count = humor.images.length;
  const added = humorAddedLabel(lang, humor.createDate, count);

  return (
    <div className={sx('container')}>
      <nav
        className={cx('crumb')}
        aria-label={pickText(lang, '위치', 'Breadcrumb')}
      >
        <Link href={humorHomePath(lang)} shallow={shallow}>
          Programmer Humor
        </Link>
        {primaryInfo && (
          <>
            <span aria-hidden>›</span>
            <Link
              href={humorTopicPath(lang, primaryInfo.slug)}
              shallow={shallow}
            >
              {humorTopicName(primaryInfo.topic, lang)}
            </Link>
          </>
        )}
      </nav>
      <article className={cx('detail')}>
        <div className={cx('detail__media')} aria-busy={loading || undefined}>
          {humor.images.map((image, i) => (
            <Shot
              key={`${humor.id}:${image.url}`}
              image={image}
              alt={imageAlt(humor.title, i, count)}
              index={i}
              count={count}
              lang={lang}
              lazy={i > 0}
            />
          ))}
        </div>
        <aside className={cx('info')}>
          <h1>{humor.title}</h1>
          {added && !loading && <div className={cx('info__when')}>{added}</div>}
          {humor.description && (
            <p className={cx('info__desc')}>{humor.description}</p>
          )}
          {humor.topics.length > 0 && (
            <div className={`${sx('chips')} ${cx('info__chips')}`}>
              {humor.topics.map((topic) => {
                const info = humorTopicInfo(topic);
                if (!info) return null;
                return (
                  <Link
                    key={topic}
                    href={humorTopicPath(lang, info.slug)}
                    shallow={shallow}
                    className={sx('chip')}
                  >
                    #{humorTopicName(topic, lang)}
                  </Link>
                );
              })}
            </div>
          )}
          {humor.source && (
            <div className={cx('info__src')}>
              {pickText(lang, '출처', 'Source')} · {humor.source}
            </div>
          )}
          <div className={cx('info__acts')}>
            <button
              type="button"
              className={sx('act', 'act--lol')}
              aria-pressed={lolOn}
              onClick={onLol}
            >
              {lolLabel(lang, lolOn)}
            </button>
            <button
              type="button"
              className={sx('act', 'act--share')}
              onClick={onCopy}
            >
              <LinkIcon />
              {pickText(lang, '링크 복사', 'Copy link')}
            </button>
          </div>
          <nav
            className={sx('nav')}
            aria-label={pickText(lang, '유머 넘기기', 'Browse')}
          >
            {full.prevId ? (
              <Link
                href={humorFullPath(lang, full.prevId)}
                shallow={shallow}
                rel="prev"
              >
                <LeftIcon />
                {pickText(lang, '이전', 'Prev')}
              </Link>
            ) : (
              <span className={sx('off')} aria-disabled="true">
                <LeftIcon />
                {pickText(lang, '이전', 'Prev')}
              </span>
            )}
            <button type="button" onClick={onRandom}>
              {pickText(lang, '아무거나', 'Random')}
            </button>
            {full.nextId ? (
              <Link
                href={humorFullPath(lang, full.nextId)}
                shallow={shallow}
                rel="next"
              >
                {pickText(lang, '다음', 'Next')}
                <RightIcon />
              </Link>
            ) : (
              <span className={sx('off')} aria-disabled="true">
                {pickText(lang, '다음', 'Next')}
                <RightIcon />
              </span>
            )}
          </nav>
        </aside>
      </article>
      {primaryInfo && full.same.length > 0 && (
        <HumorRail
          lang={lang}
          topic={primaryInfo.topic}
          allHref={humorTopicPath(lang, primaryInfo.slug)}
          items={full.same}
          hrefFor={(id) => humorFullPath(lang, id)}
          shallow={shallow}
        />
      )}
    </div>
  );
};

export default HumorDetailView;
