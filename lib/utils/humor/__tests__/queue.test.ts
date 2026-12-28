import {
  buildQueue,
  pickRandomId,
  resumeNote,
  stripWindow,
} from 'lib/utils/humor/queue';
import {
  buildViewerModel,
  locateInQueue,
  pickSameTopic,
} from 'lib/utils/humor/view';
import { seededShuffle } from 'lib/utils/humor/order';
import { HumorListItem } from 'model/humor';

const ids = (list: { id: number }[]) => list.map((h) => h.id);
const order = [5, 3, 9, 1, 7].map((id) => ({ id }));

describe('대기 줄', () => {
  it('본 기록이 없으면(서버) 그날 순서 그대로 첫 장에서 연다', () => {
    const q = buildQueue(order, null);
    expect(ids(q.list)).toEqual([5, 3, 9, 1, 7]);
    expect(q.start).toBe(0);
    expect(q.done).toBe(false);
  });

  it('본 것을 앞에, 안 본 것을 뒤에 세우고 안 본 첫 장에서 연다', () => {
    const q = buildQueue(order, new Set([9, 7]));
    expect(ids(q.list)).toEqual([9, 7, 5, 3, 1]);
    expect(q.start).toBe(2);
    expect(q.done).toBe(false);
    expect(resumeNote(q, 2)).toEqual({ kind: 'resume', count: 2, firstId: 9 });
    expect(resumeNote(q, 3)).toBeNull();
  });

  it('범위의 것을 다 봤으면 첫 장에서 열고 "다 봤어요"', () => {
    const q = buildQueue(order, new Set([1, 3, 5, 7, 9]));
    expect(q.start).toBe(0);
    expect(q.done).toBe(true);
    expect(resumeNote(q, 0)).toEqual({ kind: 'done' });
    expect(resumeNote(q, 1)).toBeNull();
  });

  it('범위 밖의 본 기록은 상관없다', () => {
    const q = buildQueue(order, new Set([100]));
    expect(ids(q.list)).toEqual([5, 3, 9, 1, 7]);
    expect(q.start).toBe(0);
    expect(resumeNote(q, 0)).toBeNull();
  });

  it('썸네일은 지금 장의 앞 2장 · 뒤 12장만', () => {
    expect(stripWindow(43, 0)).toEqual({ from: 0, to: 13 });
    expect(stripWindow(43, 20)).toEqual({ from: 18, to: 33 });
    expect(stripWindow(43, 42)).toEqual({ from: 40, to: 43 });
    expect(stripWindow(3, 1)).toEqual({ from: 0, to: 3 });
  });

  it('아무거나: 지금 것을 뺀 안 본 것, 다 봤으면 지금 것을 뺀 아무것이나', () => {
    const list = [1, 2, 3].map((id) => ({ id }));
    expect(pickRandomId(list, 1, new Set([2]), () => 0)).toBe(3);
    expect(pickRandomId(list, 1, new Set([2, 3]), () => 0.99)).toBe(3);
    expect(pickRandomId(list, 1, new Set([2, 3]), () => 0)).toBe(2);
    expect(pickRandomId([{ id: 1 }], 1, new Set(), () => 0)).toBeNull();
  });
});

const humor = (id: number): HumorListItem => ({
  id,
  title: `t${id}`,
  thumb_url: `https://x/${id}.jpg`,
  image_count: 1,
  topics: id % 2 ? ['GIT'] : ['WORK', 'GIT'],
});

describe('넘겨 보기 모델', () => {
  const list = Array.from({ length: 40 }, (_, i) => humor(i + 1));

  it('자리 · 앞뒤 · 전체 목록 쪽(15개씩, 지금 장이 든 쪽)', () => {
    const q = buildQueue(list, null);
    const m = buildViewerModel(q, 20, null);
    expect(m.currentId).toBe(21);
    expect(m.prevId).toBe(20);
    expect(m.nextId).toBe(22);
    expect(m.firstId).toBe(1);
    expect(m.total).toBe(40);
    expect(m.index.page).toBe(1);
    expect(m.index.pageCount).toBe(3);
    expect(m.index.from).toBe(15);
    expect(m.index.to).toBe(30);
    expect(m.index.items).toHaveLength(15);
    expect(m.strip.map((s) => s.pos)).toEqual(
      Array.from({ length: 15 }, (_, i) => 18 + i)
    );
    expect(m.resume).toBeNull();
  });

  it('맨 끝 장에서는 다음이 없다(화면은 "처음으로")', () => {
    const m = buildViewerModel(buildQueue(list, null), 39, null);
    expect(m.nextId).toBeNull();
    expect(m.index.page).toBe(2);
    expect(m.index.items).toHaveLength(10);
  });

  it('본 기록으로 본 것 표시 · 안내를 붙이고, 쪽을 넘겨도 위쪽 자리는 그대로', () => {
    const seen = new Set([1, 2, 3]);
    const q = buildQueue(list, seen);
    const m = buildViewerModel(q, q.start, seen, 2);
    expect(m.currentId).toBe(4);
    expect(m.resume).toEqual({ kind: 'resume', count: 3, firstId: 1 });
    expect(m.strip[0]).toMatchObject({ id: 2, seen: true });
    expect(m.index.page).toBe(2);
    expect(m.index.items[0].pos).toBe(30);
  });

  it('번호가 없으면 시작 자리, 범위에 없는 번호는 -1', () => {
    const q = buildQueue(list, new Set([1]));
    expect(locateInQueue(q, null)).toBe(1);
    expect(locateInQueue(q, 5)).toBe(4);
    expect(locateInQueue(q, 999)).toBe(-1);
  });

  it('같은 주제: 지금 것을 빼고 대표 주제를 가진 것, 12장까지', () => {
    const same = pickSameTopic(list, 3, 'GIT', seededShuffle);
    expect(same).toHaveLength(12);
    expect(same.every((h) => h.id !== 3 && h.topics.includes('GIT'))).toBe(
      true
    );
    expect(pickSameTopic(list, 3, 'WORK', seededShuffle)).toHaveLength(12);
    expect(pickSameTopic(list, 3, undefined, seededShuffle)).toEqual([]);
    expect(pickSameTopic(list, 3, 'GIT', seededShuffle)).toEqual(same);
  });
});
