import { pageWindow } from 'lib/utils/host/paging';

// 아래 "전체 목록"(설계 10.1): 범위의 순서대로 15개씩, 쪽 번호 5개 + 앞 · 다음(주최자 목록 HostPager 와 같은 창).
// 처음에는 지금 장이 든 쪽. 쪽은 0부터 센다
export const INDEX_PER_PAGE = 15;

export const indexPageCount = (length: number, per = INDEX_PER_PAGE): number =>
  Math.max(1, Math.ceil(length / per));

export const indexPageOf = (index: number, per = INDEX_PER_PAGE): number =>
  Math.max(0, Math.floor(index / per));

export const clampIndexPage = (
  page: number,
  length: number,
  per = INDEX_PER_PAGE
): number => Math.min(Math.max(page, 0), indexPageCount(length, per) - 1);

// 그 쪽에 드는 자리 [from, to)
export const indexPageRange = (
  page: number,
  length: number,
  per = INDEX_PER_PAGE
): { from: number; to: number } => {
  const p = clampIndexPage(page, length, per);
  return { from: p * per, to: Math.min(length, p * per + per) };
};

export const indexPageNumbers = (page: number, length: number): number[] =>
  pageWindow(clampIndexPage(page, length), indexPageCount(length));
