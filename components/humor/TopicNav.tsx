import React from 'react';
import classNames from 'classnames/bind';

import Link from 'next/link';

import { humorHomePath, humorTopicPath, pickText } from 'lib/utils/humor/lang';
import { visibleTopicCounts } from 'lib/utils/humor/topics';
import { HumorLang, HumorTopic, HumorTopicCount } from 'model/humor';

import style from './HumorViewer.module.scss';

const cx = classNames.bind(style);

// 왼쪽 주제 목록(전체 + 건수가 있는 주제). 휴대폰에서는 옆으로 미는 알약 줄

interface TopicNavProps {
  lang: HumorLang;
  total: number;
  topics: HumorTopicCount[];
  active: HumorTopic | null;
  shallow: boolean;
}

const TopicNav = ({ lang, total, topics, active, shallow }: TopicNavProps) => (
  <aside className={cx('side')}>
    <span className={cx('side__label')}>
      {pickText(lang, '주제', 'Topics')}
    </span>
    <ul className={cx('side__list')}>
      <li>
        <Link
          href={humorHomePath(lang)}
          shallow={shallow}
          className={cx('tag', { on: active === null })}
          aria-current={active === null ? 'page' : undefined}
        >
          {pickText(lang, '전체', 'All')}
          <em>{total}</em>
        </Link>
      </li>
      {visibleTopicCounts(topics).map(({ info, count }) => {
        const on = active === info.topic;
        return (
          <li key={info.topic}>
            <Link
              href={humorTopicPath(lang, info.slug)}
              shallow={shallow}
              className={cx('tag', { on })}
              aria-current={on ? 'page' : undefined}
            >
              {lang === 'ko' ? info.ko : info.en}
              <em>{count}</em>
            </Link>
          </li>
        );
      })}
    </ul>
  </aside>
);

export default TopicNav;
