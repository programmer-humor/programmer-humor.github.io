// 대기 줄(설계 10.1 "순서와 대기 줄"). 범위의 그날 순서에서 이미 본 것을 앞에, 안 본 것을 뒤에 세우고
// 안 본 첫 장에서 연다. 화면을 연 동안 범위마다 한 번만 세운다(넘기는 동안 순서가 흔들리지 않게 — 쓰는 쪽이 들고 있는다).

export interface HumorQueue<T> {
  list: T[];
  /** 번호 없는 주소(/humor/{lang})로 열 때의 자리: 안 본 첫 장. 다 봤으면 0 */
  start: number;
  /** 범위의 것을 다 봤다 */
  done: boolean;
}

// seen 이 null 이면(서버가 그리는 화면 — 본 기록은 브라우저에만 있다) 그날 순서 그대로 첫 장에서 연다
export const buildQueue = <T extends { id: number }>(
  ordered: readonly T[],
  seen: ReadonlySet<number> | null
): HumorQueue<T> => {
  if (!seen) return { list: ordered.slice(), start: 0, done: false };
  const before = ordered.filter((h) => seen.has(h.id));
  const fresh = ordered.filter((h) => !seen.has(h.id));
  return {
    list: before.concat(fresh),
    start: fresh.length ? before.length : 0,
    done: fresh.length === 0 && before.length > 0,
  };
};

export const indexOfId = <T extends { id: number }>(
  list: readonly T[],
  id: number
): number => list.findIndex((h) => h.id === id);

// 글 칸 위의 한 번짜리 안내: 안 본 첫 장으로 열었을 때 "지난번 N번째까지 봤어요", 다 봐서 첫 장으로 열었을 때 "다 봤어요"
export type ResumeNote =
  | { kind: 'resume'; count: number; firstId: number }
  | { kind: 'done' }
  | null;

export const resumeNote = <T extends { id: number }>(
  queue: HumorQueue<T>,
  index: number
): ResumeNote => {
  if (queue.start > 0 && index === queue.start) {
    return { kind: 'resume', count: queue.start, firstId: queue.list[0].id };
  }
  if (queue.done && index === 0) return { kind: 'done' };
  return null;
};

// 대기 줄 썸네일: 지금 장의 앞 2장 · 뒤 12장만 그린다
export const STRIP_BEFORE = 2;
export const STRIP_AFTER = 12;

export const stripWindow = (
  length: number,
  index: number
): { from: number; to: number } => ({
  from: Math.max(0, index - STRIP_BEFORE),
  to: Math.min(length, index + STRIP_AFTER + 1),
});

// 아무거나: 범위 안에서 지금 것을 뺀 안 본 것 가운데 하나, 다 봤으면 지금 것을 뺀 아무것이나. 고를 것이 없으면 null
export const pickRandomId = <T extends { id: number }>(
  list: readonly T[],
  currentId: number | null,
  seen: ReadonlySet<number>,
  random: () => number = Math.random
): number | null => {
  const others = list.filter((h) => h.id !== currentId);
  const fresh = others.filter((h) => !seen.has(h.id));
  const pool = fresh.length ? fresh : others;
  if (!pool.length) return null;
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))].id;
};
