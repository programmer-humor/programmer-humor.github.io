// 옆으로 미는 줄을 마우스로 끌기(설계 10.2, D16). 시안 ph-base.js 의 판정 그대로.
// 카드 줄(같은 주제)은 40px 넘게 끌면 놓을 때 끈 방향의 다음 카드에 맞춰 서고, 덜 끌면 제자리로 돌아간다.
// 대기 줄 썸네일은 끈 만큼만 움직인다(맞춰 서지 않는다). 끈 뒤의 누름은 삼킨다(쓰는 쪽).

export const RAIL_SNAP_PX = 40;
// 이만큼 움직이기 전에는 누름으로 본다
export const RAIL_DRAG_START_PX = 5;

// offsets: 카드마다 줄 왼쪽 끝에서의 거리(첫 카드가 0). start: 끌기 전 scrollLeft, now: 놓을 때 scrollLeft, max: 끝까지 민 scrollLeft
export const railSnapTarget = (
  offsets: readonly number[],
  start: number,
  now: number,
  max: number
): number => {
  const moved = now - start;
  if (Math.abs(moved) < RAIL_SNAP_PX || offsets.length === 0) return start;
  const at = offsets.map((o) => Math.min(o, max));
  if (moved > 0) {
    const next = at.find((o) => o >= now - 1);
    return next === undefined ? max : next;
  }
  for (let i = at.length - 1; i >= 0; i--) if (at[i] <= now + 1) return at[i];
  return 0;
};
