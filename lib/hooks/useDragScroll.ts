import { RefObject, useEffect } from 'react';

import { RAIL_DRAG_START_PX, railSnapTarget } from 'lib/utils/humor/rail';

// 옆으로 미는 줄을 마우스로 끌기(설계 10.1 · 10.2, 시안 ph-base.js). 손가락 · 트랙패드는 원래 된다.
// 'free' 는 끈 만큼만(대기 줄 썸네일), 'snap' 은 40px 넘게 끌었으면 놓을 때 끈 방향의 다음 칸에 맞춰 선다(같은 주제 카드 줄).
// 끈 뒤의 누름(링크 열기)은 삼킨다.
export const useDragScroll = (
  ref: RefObject<HTMLElement | null>,
  mode: 'free' | 'snap',
  classes: { dragging: string; settling?: string },
  // 줄의 내용이 바뀌면 다시 건다
  deps: unknown[] = []
) => {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let drag: { x: number; left: number; on: boolean } | null = null;
    let settleTimer = 0;

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      if (el.scrollWidth <= el.clientWidth) return;
      drag = { x: event.clientX, left: el.scrollLeft, on: false };
    };
    const onMove = (event: PointerEvent) => {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      if (!drag.on) {
        if (Math.abs(dx) < RAIL_DRAG_START_PX) return;
        drag.on = true;
        el.classList.add(classes.dragging);
      }
      el.scrollLeft = drag.left - dx;
    };
    const onUp = () => {
      if (!drag) return;
      const done = drag;
      drag = null;
      if (!done.on) return;
      el.classList.remove(classes.dragging);
      if (mode === 'snap') {
        const children = Array.from(el.children) as HTMLElement[];
        const max = el.scrollWidth - el.clientWidth;
        const base = children.length ? children[0].offsetLeft : 0;
        const to = railSnapTarget(
          children.map((c) => c.offsetLeft - base),
          done.left,
          el.scrollLeft,
          max
        );
        // 맞춰 서는 동안은 붙기(scroll-snap)를 꺼 둔다. 켜 두면 가까운 칸으로 먼저 튄다
        if (classes.settling) el.classList.add(classes.settling);
        const reduce = window.matchMedia(
          '(prefers-reduced-motion: reduce)'
        ).matches;
        el.scrollTo({ left: to, behavior: reduce ? 'auto' : 'smooth' });
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => {
          if (classes.settling) el.classList.remove(classes.settling);
        }, 520);
      }
      const swallow = (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
      };
      window.addEventListener('click', swallow, true);
      window.setTimeout(
        () => window.removeEventListener('click', swallow, true),
        0
      );
    };
    const onDragStart = (event: Event) => event.preventDefault();

    el.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
    el.addEventListener('dragstart', onDragStart);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      el.removeEventListener('dragstart', onDragStart);
      window.clearTimeout(settleTimer);
    };
  }, [ref, mode, classes.dragging, classes.settling, ...deps]);
};
