import React from 'react';
import classNames from 'classnames/bind';

import Link from 'next/link';

import { CheckIcon, LeftIcon, RightIcon } from 'components/humor/icons';
import { pickText } from 'lib/utils/humor/lang';
import { HumorViewerModel } from 'lib/utils/humor/view';
import { HumorLang } from 'model/humor';

import style from './HumorViewer.module.scss';

const cx = classNames.bind(style);

// 전체 목록(설계 10.1 "전체 목록"): 범위의 순서대로 제목 링크 15개씩. 처음에는 지금 장이 든 쪽.
// 쪽을 넘겨도 위쪽(이미지 · 글 칸)은 그대로. 본 것은 제목 뒤에 체크. 검색 엔진이 따라가는 링크이기도 하다

interface IndexListProps {
  lang: HumorLang;
  heading: string;
  total: number;
  currentPos: number;
  index: HumorViewerModel['index'];
  hrefFor: (id: number) => string;
  shallow: boolean;
  onPage: (page: number) => void;
}

const IndexList = ({
  lang,
  heading,
  total,
  currentPos,
  index,
  hrefFor,
  shallow,
  onPage,
}: IndexListProps) => {
  const count = pickText(
    lang,
    `${total}장`,
    `${total} ${total === 1 ? 'post' : 'posts'}`
  );
  return (
    <section className={cx('index')}>
      <div className={cx('index__head')}>
        <h2>{heading}</h2>
        <em>
          {count}
          {index.pageCount > 1 ? ` · ${index.from + 1}–${index.to}` : ''}
        </em>
      </div>
      <ol>
        {index.items.map((item) => {
          const on = item.pos === currentPos;
          return (
            <li key={item.id}>
              <Link
                href={hrefFor(item.id)}
                shallow={shallow}
                className={cx({ on, seen: !on && item.seen })}
                aria-current={on ? 'true' : undefined}
              >
                <i>{item.pos + 1}</i>
                {item.title}
                {!on && item.seen && (
                  <CheckIcon label={pickText(lang, '봤어요', 'Seen')} />
                )}
              </Link>
            </li>
          );
        })}
      </ol>
      {index.pageCount > 1 && (
        <nav
          className={cx('pager')}
          aria-label={pickText(lang, '목록 쪽 번호', 'List pages')}
        >
          <button
            type="button"
            disabled={index.page === 0}
            aria-label={pickText(lang, '앞 쪽', 'Previous page')}
            onClick={() => onPage(index.page - 1)}
          >
            <LeftIcon />
          </button>
          {index.numbers.map((n) => (
            <button
              type="button"
              key={n}
              className={cx({ on: n === index.page })}
              aria-current={n === index.page ? 'page' : undefined}
              onClick={() => onPage(n)}
            >
              {n + 1}
            </button>
          ))}
          <button
            type="button"
            disabled={index.page === index.pageCount - 1}
            aria-label={pickText(lang, '다음 쪽', 'Next page')}
            onClick={() => onPage(index.page + 1)}
          >
            <RightIcon />
          </button>
        </nav>
      )}
    </section>
  );
};

export default IndexList;
