// 여러 장짜리 이미지 넘기기 판정(설계 10.1, D4). 손가락 밀기 · 마우스 끌기 · 트랙패드 두 손가락 옆 밀기는
// 같은 유머 안의 이미지만 넘기고 끝에서는 멈춘다. 시안 m06-one.html 의 값 그대로.

// 이만큼 넘게 끌면 넘어간다
export const SWIPE_PAGE_PX = 40;
// 끌기로 보기 시작하는 거리(가로가 세로의 1.2배를 넘어야 — 세로 스크롤과 구분)
export const SWIPE_START_PX = 6;
// 더 넘길 이미지가 없는 쪽으로는 조금만 끌려 온다
export const SWIPE_EDGE_RESIST = 0.22;
// 트랙패드: 한 번 밀 때 한 장. 옆으로 이만큼 모이면 넘기고, 손이 멈출 때(WHEEL_IDLE_MS)까지 이어지는 값은 버린다
export const WHEEL_PAGE_DELTA = 50;
export const WHEEL_IDLE_MS = 160;

export const isHorizontalDrag = (dx: number, dy: number): boolean =>
  Math.abs(dx) >= SWIPE_START_PX && Math.abs(dx) >= Math.abs(dy) * 1.2;

// 끄는 동안 이미지가 따라오는 거리
export const dragOffset = (dx: number, page: number, last: number): number => {
  const atEdge = (dx > 0 && page <= 0) || (dx < 0 && page >= last);
  return atEdge ? dx * SWIPE_EDGE_RESIST : dx;
};

// 놓았을 때 갈 장. 왼쪽으로 끌면(dx < 0) 다음 장
export const settlePage = (dx: number, page: number, last: number): number => {
  if (Math.abs(dx) <= SWIPE_PAGE_PX) return page;
  const to = page + (dx < 0 ? 1 : -1);
  return to >= 0 && to <= last ? to : page;
};

// 트랙패드 옆 밀기 한 번(모인 값)으로 갈 장. 넘기지 않으면 null
export const wheelPage = (
  accumulated: number,
  page: number,
  last: number
): number | null => {
  if (Math.abs(accumulated) <= WHEEL_PAGE_DELTA) return null;
  const to = page + (accumulated > 0 ? 1 : -1);
  return to >= 0 && to <= last ? to : null;
};
