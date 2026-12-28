import React, { useCallback, useEffect, useRef, useState } from 'react';
import classNames from 'classnames/bind';

import Link from 'next/link';

import { LeftIcon, RightIcon, ZoomIcon } from 'components/humor/icons';
import { pickText } from 'lib/utils/humor/lang';
import { imageAlt, stageKind, touchesFrame } from 'lib/utils/humor/stage';
import {
  dragOffset,
  isHorizontalDrag,
  settlePage,
  WHEEL_IDLE_MS,
  wheelPage,
} from 'lib/utils/humor/swipe';
import { HumorImage, HumorLang } from 'model/humor';

import style from './HumorViewer.module.scss';

const cx = classNames.bind(style);

// 가운데 이미지 틀(설계 10.1 "이미지 틀"). 쓰는 쪽이 key 를 유머 번호로 주므로 유머가 바뀌면 장 · 펼침이 처음으로 돌아간다.
// 여러 장일 때만 좌우 단추 · 점 · 옆으로 밀기(손가락 · 마우스 끌기 · 트랙패드)가 같은 유머 안의 이미지를 넘긴다. 끝에서는 멈춘다

interface StageProps {
  lang: HumorLang;
  title: string;
  images: HumorImage[];
  zoomHref: string;
  shallow: boolean;
  /** 설명 · 이미지를 받는 중(목록의 작은 그림을 흐리게 보인다) */
  loading?: boolean;
}

const Stage = ({
  lang,
  title,
  images,
  zoomHref,
  shallow,
  loading = false,
}: StageProps) => {
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState(0);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [flush, setFlush] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const pages = images.length;
  const last = pages - 1;
  const current = images[Math.min(page, last)];
  const multi = pages > 1;
  const kind = current && current.width > 0 ? stageKind(current) : null;
  const small = Boolean(kind?.small);
  const tall = Boolean(kind?.tall);

  const go = useCallback(
    (to: number) => {
      if (to < 0 || to > last || to === page) return;
      setDir(to > page ? 1 : -1);
      setPage(to);
      setOpen(false);
      setFailed(false);
    },
    [last, page]
  );

  // 이미지가 틀의 가로나 세로에 닿았는가(닿으면 카드 모양을 벗긴다)
  const measure = useCallback(() => {
    const frame = stageRef.current;
    const img = imgRef.current;
    if (!frame || !img || !img.offsetWidth) return;
    setFlush(
      touchesFrame(
        { width: img.offsetWidth, height: img.offsetHeight },
        { width: frame.clientWidth, height: frame.clientHeight }
      )
    );
  }, []);

  useEffect(() => {
    measure();
    const frame = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
    };
  }, [measure, page, open]);

  // 여러 장짜리: 나머지 장을 미리 받아 둔다
  useEffect(() => {
    if (!multi || loading) return;
    images.forEach((image) => {
      const pre = new Image();
      pre.src = image.url;
    });
  }, [images, multi, loading]);

  // 손가락 · 마우스 끌기: 이미지가 손을 따라오고 40px 넘게 끌면 넘어간다
  const drag = useRef<{
    x: number;
    y: number;
    id: number;
    on: boolean;
    dx: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);

  const moveImage = (offset: number | null, animate = false) => {
    const img = imgRef.current;
    if (!img) return;
    img.style.transition = animate ? 'transform .18s ease-out' : '';
    img.style.transform = offset === null ? '' : `translateX(${offset}px)`;
    if (offset !== null) img.style.animation = 'none';
    if (animate) {
      window.setTimeout(() => {
        if (imgRef.current) imgRef.current.style.transition = '';
      }, 200);
    }
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!multi) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button, a')) return;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      id: event.pointerId,
      on: false,
      dx: 0,
    };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || event.pointerId !== d.id) return;
    const dx = event.clientX - d.x;
    const dy = event.clientY - d.y;
    if (!d.on) {
      if (!isHorizontalDrag(dx, dy)) return;
      d.on = true;
      setDragging(true);
      try {
        stageRef.current?.setPointerCapture(d.id);
      } catch {
        // 붙잡지 못해도 끌기는 된다
      }
    }
    d.dx = dx;
    moveImage(dragOffset(dx, page, last));
  };

  const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || event.pointerId !== d.id) return;
    drag.current = null;
    if (!d.on) return;
    setDragging(false);
    const to = settlePage(
      event.type === 'pointercancel' ? 0 : d.dx,
      page,
      last
    );
    if (to !== page) {
      moveImage(null);
      go(to);
    } else {
      moveImage(null, true);
    }
  };

  // 트랙패드 두 손가락 옆 밀기: 한 번 밀 때 한 장만. 관성으로 이어지는 값은 손이 멈출 때까지 버린다
  const pageRef = useRef(page);
  pageRef.current = page;
  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    const frame = stageRef.current;
    if (!frame || !multi) return;
    const wheel = { acc: 0, lock: false, timer: 0 };
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      window.clearTimeout(wheel.timer);
      wheel.timer = window.setTimeout(() => {
        wheel.acc = 0;
        wheel.lock = false;
      }, WHEEL_IDLE_MS);
      if (wheel.lock) return;
      wheel.acc += event.deltaX;
      const to = wheelPage(wheel.acc, pageRef.current, last);
      if (to !== null) {
        wheel.lock = true;
        wheel.acc = 0;
        goRef.current(to);
      } else if (Math.abs(wheel.acc) > 50) {
        // 끝에서 더 밀었다: 멈춘다
        wheel.lock = true;
        wheel.acc = 0;
      }
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      frame.removeEventListener('wheel', onWheel);
      window.clearTimeout(wheel.timer);
    };
  }, [multi, last]);

  const maxWidth = kind ? `min(100%, ${kind.maxWidth}px)` : '100%';
  // 휴대폰은 틀 높이가 이미지를 따라간다. 이미지가 뜨기 전에도 받은 가로 · 세로로 자리를 잡아
  // 아래 글이 밀리지 않게, 폭을 원래 가로까지로 정해 둔다(늘리지 않는다 — 높이는 width · height 속성의 비율)
  const imageStyle = {
    maxWidth,
    ...(kind ? { '--img-w': `min(100%, ${current.width}px)` } : {}),
  } as React.CSSProperties;

  return (
    <div
      ref={stageRef}
      className={cx('stage', {
        'is-small': small,
        'is-tall': tall,
        open,
        'is-multi': multi,
        'is-dragging': dragging,
        'is-flush': flush && !small,
        'is-loading': loading,
      })}
      data-dir={dir || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      <Link href={zoomHref} shallow={shallow} className={cx('stage__zoom')}>
        <ZoomIcon />
        {pickText(lang, '크게 보기', 'View larger')}
      </Link>
      {multi && (
        <span className={cx('stage__n')}>
          {page + 1} / {pages}
        </span>
      )}
      {failed || !current ? (
        <p className={cx('stage__error')}>
          {pickText(
            lang,
            '이미지를 불러오지 못했어요',
            'Couldn’t load the image'
          )}
        </p>
      ) : (
        // 원본을 그대로 쓴다(next.config.js images.unoptimized). 틀 안에 맞추는 크기는 CSS 가 정한다
        <img
          key={`${page}:${current.url}`}
          ref={imgRef}
          className={cx('stage__img')}
          src={current.url}
          width={current.width || undefined}
          height={current.height || undefined}
          style={imageStyle}
          alt={imageAlt(title, page, pages)}
          draggable={false}
          onLoad={measure}
          onError={() => setFailed(true)}
        />
      )}
      {tall && !open && (
        <button
          type="button"
          className={cx('stage__expand')}
          onClick={() => setOpen(true)}
        >
          {pickText(lang, '펼쳐 보기', 'Show all')}
        </button>
      )}
      {multi && (
        <>
          <div className={cx('stage__dots')}>
            {images.map((image, i) => (
              <button
                type="button"
                key={image.url}
                aria-current={i === page}
                aria-label={`${i + 1} / ${pages}`}
                onClick={() => go(i)}
              >
                <i />
              </button>
            ))}
          </div>
          <button
            type="button"
            className={cx('stage__go', 'stage__go--prev')}
            disabled={page === 0}
            aria-label={pickText(lang, '앞 이미지', 'Previous image')}
            onClick={() => go(page - 1)}
          >
            <LeftIcon />
          </button>
          <button
            type="button"
            className={cx('stage__go', 'stage__go--next')}
            disabled={page === last}
            aria-label={pickText(lang, '다음 이미지', 'Next image')}
            onClick={() => go(page + 1)}
          >
            <RightIcon />
          </button>
        </>
      )}
    </div>
  );
};

export default Stage;
