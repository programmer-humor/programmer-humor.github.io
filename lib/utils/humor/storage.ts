// 브라우저에만 두는 기록(설계 10.6, D11). 서버로 보내지 않는다.
//   ph-seen  본 유머 번호(본 순서대로) — 1,000개에 약 5KB
//   ph-lol   웃겼어요를 누른 번호 — 단추가 눌린 모양을 기억하는 데만 쓴다
// 테마는 사이트 것(dev-event:theme, context/window.tsx)을 그대로 쓴다.

export const HUMOR_SEEN_KEY = 'ph-seen';
export const HUMOR_LOL_KEY = 'ph-lol';

// 저장값(JSON 배열)을 번호 목록으로. 모양이 틀리면 빈 목록, 양의 정수가 아닌 것 · 겹친 것은 버린다
export const parseIdList = (raw: string | null): number[] => {
  if (!raw) return [];
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  const out: number[] = [];
  const seen = new Set<number>();
  for (const v of value) {
    const n = Number(v);
    if (!Number.isSafeInteger(n) || n <= 0 || seen.has(n)) continue;
    seen.add(n);
    out.push(n);
  }
  return out;
};

type Store = Pick<Storage, 'getItem' | 'setItem'>;

const browserStore = (): Store | null => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null; // 사생활 보호 모드 등에서 저장소를 열 수 없다
  }
};

export const readIds = (key: string, store = browserStore()): number[] => {
  try {
    return store ? parseIdList(store.getItem(key)) : [];
  } catch {
    return [];
  }
};

const writeIds = (key: string, ids: number[], store: Store | null) => {
  try {
    store?.setItem(key, JSON.stringify(ids));
  } catch {
    // 저장하지 못하면 이번 방문에만 남는다
  }
};

// 뒤에 더한다(이미 있으면 그대로). 바뀐 목록을 돌려준다
export const addId = (key: string, id: number, store = browserStore()) => {
  const ids = readIds(key, store);
  if (!ids.includes(id)) {
    ids.push(id);
    writeIds(key, ids, store);
  }
  return ids;
};

// 있으면 빼고 없으면 더한다. 더했으면 true
export const toggleId = (
  key: string,
  id: number,
  store = browserStore()
): boolean => {
  const ids = readIds(key, store);
  const at = ids.indexOf(id);
  if (at >= 0) ids.splice(at, 1);
  else ids.push(id);
  writeIds(key, ids, store);
  return at < 0;
};
