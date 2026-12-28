import React, { useRef } from 'react';
import classNames from 'classnames/bind';

import Link from 'next/link';

import { LeftIcon, RightIcon, StackIcon } from 'components/humor/icons';
import { useDragScroll } from 'lib/hooks/useDragScroll';
import { pickText } from 'lib/utils/humor/lang';
import { humorTopicName } from 'lib/utils/humor/topics';
import { HumorLang, HumorListItem, HumorTopic } from 'model/humor';

import shared from './HumorShared.module.scss';
import style from './HumorDetail.module.scss';

const cx = classNames.bind(style);
const sx = classNames.bind(shared);

// 크게 보기 아래 "같은 주제" 카드 줄(설계 10.2). 마우스로 40px 넘게 끌면 놓을 때 끈 방향의 다음 카드에 맞춰 선다

interface HumorRailProps {
  lang: HumorLang;
  topic: HumorTopic;
  allHref: string;
  items: HumorListItem[];
  hrefFor: (id: number) => string;
  shallow: boolean;
}

const HumorRail = ({
  lang,
  topic,
  allHref,
  items,
  hrefFor,
  shallow,
}: HumorRailProps) => {
  const railRef = useRef<HTMLDivElement>(null);
  useDragScroll(
    railRef,
    'snap',
    { dragging: cx('is-dragging'), settling: cx('is-settling') },
    [items.length]
  );

  const scroll = (dir: number) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({
      left: dir * Math.max(280, rail.clientWidth - 140),
      behavior: 'smooth',
    });
  };

  return (
    <section className={cx('more')}>
      <div className={cx('shelf__head')}>
        <h2>{pickText(lang, '같은 주제', 'More like this')}</h2>
        <em>#{humorTopicName(topic, lang)}</em>
        <Link href={allHref} shallow={shallow} className={cx('shelf__all')}>
          {pickText(lang, '모두 보기', 'See all')}
        </Link>
        {items.length >= 4 && (
          <div className={cx('shelf__arrows')}>
            <button
              type="button"
              aria-label={pickText(lang, '앞으로', 'Back')}
              onClick={() => scroll(-1)}
            >
              <LeftIcon />
            </button>
            <button
              type="button"
              aria-label={pickText(lang, '더 보기', 'More')}
              onClick={() => scroll(1)}
            >
              <RightIcon />
            </button>
          </div>
        )}
      </div>
      <div ref={railRef} className={cx('rail')}>
        {items.map((item) => (
          <Link
            key={item.id}
            href={hrefFor(item.id)}
            shallow={shallow}
            className={cx('card')}
          >
            <span className={cx('card__thumb')}>
              <img
                src={item.thumb_url}
                alt={item.title}
                loading="lazy"
                draggable={false}
              />
              {item.image_count > 1 && (
                <em className={cx('badge')}>
                  <StackIcon />
                  {item.image_count}
                  {pickText(lang, '장', '')}
                </em>
              )}
            </span>
            <span className={cx('card__body')}>
              <span className={cx('card__title')}>{item.title}</span>
              <span className={`${sx('chips')} ${cx('card__chips')}`}>
                {item.topics.slice(0, 2).map((t) => (
                  <span key={t} className={sx('chip')}>
                    #{humorTopicName(t, lang)}
                  </span>
                ))}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default HumorRail;
