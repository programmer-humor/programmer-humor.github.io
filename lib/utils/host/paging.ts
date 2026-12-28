// 페이지 번호: 지금 페이지를 가운데에 두고 최대 max개. 0부터 센다.
export const pageWindow = (
  current: number,
  totalPages: number,
  max = 5
): number[] => {
  if (totalPages <= 0) return [];
  const size = Math.min(max, totalPages);
  const clamped = Math.min(Math.max(current, 0), totalPages - 1);
  const start = Math.min(
    Math.max(clamped - Math.floor(size / 2), 0),
    totalPages - size
  );
  const pages: number[] = [];
  for (let i = 0; i < size; i += 1) pages.push(start + i);
  return pages;
};

export interface MoreState {
  hasMore: boolean;
  /** "받은 수/총수" */
  label: string;
}

// "지난 행사 더 보기 (받은 수/총수)". 받은 수가 총수를 넘으면(그 사이 새로 연결된 행사) 총수에 맞춘다
export const moreState = (received: number, total: number): MoreState => {
  const safeTotal = Math.max(total, 0);
  const shown = Math.min(Math.max(received, 0), safeTotal);
  return { hasMore: shown < safeTotal, label: `${shown}/${safeTotal}` };
};
