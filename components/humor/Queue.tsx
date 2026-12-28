import React, { useRef } from 'react';
import classNames from 'classnames/bind';

import Link from 'next/link';

import { useDragScroll } from 'lib/hooks/useDragScroll';
import { pickText } from 'lib/utils/humor/lang';
import { HumorStripItem } from 'lib/utils/humor/view';
import { HumorLang } from 'model/humor';

import style from './HumorViewer.module.scss';

const cx = classNames.bind(style);

// 대기 줄(설계 10.1 "순서와 대기 줄"): 범위 이름 · "35 / 43" · "N장 남았어요" · 진행 띠 · 썸네일(지금 장의 앞 2 · 뒤 12)

interface QueueProps {
  lang: HumorLang;
  scopeName: string;
  pos: number;
  total: number;
  strip: HumorStripItem[];
  hrefFor: (id: number) => string;
  shallow: boolean;
}

const Queue = ({
  lang,
  scopeName,
  pos,
  total,
  strip,
  hrefFor,
  shallow,
}: QueueProps) => {
  const stripRef = useRef<HTMLDivElement>(null);
  useDragScroll(stripRef, 'free', { dragging: cx('is-dragging') });
  const left = total - pos - 1;
  const width = `${(((pos + 1) / total) * 100).toFixed(1)}%`;

  return (
    <section className={cx('queue')}>
      <div className={cx('queue__head')}>
        <h2>{scopeName}</h2>
        <b className={cx('queue__pos')}>
          {pos + 1} <span>/ {total}</span>
        </b>
        <em>
          {left > 0
            ? pickText(lang, `${left}장 남았어요`, `${left} to go`)
            : pickText(lang, '마지막 장이에요', 'This is the last one')}
        </em>
      </div>
      <div
        className={cx('track')}
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={pos + 1}
        aria-label={scopeName}
      >
        <span style={{ width }} />
      </div>
      <div ref={stripRef} className={cx('strip')}>
        {strip.map((item) => {
          const on = item.pos === pos;
          return (
            <Link
              key={item.id}
              href={hrefFor(item.id)}
              shallow={shallow}
              className={cx({ on, seen: !on && item.seen })}
              aria-current={on ? 'true' : undefined}
              title={item.title}
            >
              {/* 작은 그림(가로 480px). 지금 장 뒤 9장까지만 바로 받는다(시안) */}
              <img
                src={item.thumb}
                alt={item.title}
                loading={item.pos - pos <= 9 ? undefined : 'lazy'}
                draggable={false}
              />
              <i>{item.pos + 1}</i>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default Queue;
