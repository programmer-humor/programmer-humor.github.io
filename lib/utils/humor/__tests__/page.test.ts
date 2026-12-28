import { resolveHumorPage, scopeTopicOf } from 'lib/utils/humor/page';
import { scopeOrder } from 'lib/utils/humor/order';
import { HumorListItem, HumorListResponse, HumorTopic } from 'model/humor';

const item = (id: number, topics: HumorTopic[]): HumorListItem => ({
  id,
  title: `유머 ${id}`,
  thumb_url: `https://img.example/${id}.jpg`,
  image_count: 1,
  topics,
});

const humors = [
  item(1, ['GIT']),
  item(2, ['WORK', 'GIT']),
  item(3, ['AI']),
  item(4, ['GIT']),
  item(5, ['CAT']),
];
const list: HumorListResponse = { total: humors.length, topics: [], humors };
const DAY = '2026-12-10';

describe('resolveHumorPage', () => {
  it('목록에 없는 번호(숨김 · 영어 화면의 한국어 이미지 유머)는 404, 크게 보기도 같다', () => {
    expect(
      resolveHumorPage(list, 'ko', { kind: 'item', id: 99, topic: null }, DAY)
    ).toEqual({ kind: 'notFound' });
    expect(resolveHumorPage(list, 'en', { kind: 'full', id: 99 }, DAY)).toEqual(
      { kind: 'notFound' }
    );
  });

  it('유머가 하나도 없으면 첫 화면은 빈 화면, 주제 주소는 첫 화면으로', () => {
    const empty = { total: 0, topics: [], humors: [] };
    expect(resolveHumorPage(empty, 'ko', { kind: 'home' }, DAY)).toEqual({
      kind: 'empty',
    });
    expect(
      resolveHumorPage(empty, 'en', { kind: 'topic', topic: 'git' }, DAY)
    ).toEqual({ kind: 'redirect', destination: '/humor/en/' });
  });

  it('그 언어에 0건인 주제는 그 언어의 첫 화면으로', () => {
    expect(
      resolveHumorPage(list, 'en', { kind: 'topic', topic: 'korea' }, DAY)
    ).toEqual({ kind: 'redirect', destination: '/humor/en/' });
  });

  it('번호가 ?topic 주제에 없으면 ?topic 을 버린 주소로', () => {
    expect(
      resolveHumorPage(list, 'ko', { kind: 'item', id: 3, topic: 'git' }, DAY)
    ).toEqual({ kind: 'redirect', destination: '/humor/ko/3/' });
  });

  it('첫 화면은 그날 순서의 첫 장, 서버는 본 기록 없이 그린다', () => {
    const r = resolveHumorPage(list, 'ko', { kind: 'home' }, DAY);
    const first = scopeOrder(humors, DAY, null)[0].id;
    expect(r.kind).toBe('ok');
    if (r.kind !== 'ok') return;
    expect(r.currentId).toBe(first);
    expect(r.full).toBeNull();
    expect(r.viewer?.pos).toBe(0);
    expect(r.viewer?.total).toBe(5);
    expect(r.viewer?.resume).toBeNull();
  });

  it('주제 화면은 그 주제의 그날 순서, 유머 하나는 그 번호에서 연다', () => {
    const topic = resolveHumorPage(
      list,
      'ko',
      { kind: 'topic', topic: 'git' },
      DAY
    );
    expect(topic.kind === 'ok' && topic.viewer?.total).toBe(3);
    const one = resolveHumorPage(
      list,
      'ko',
      { kind: 'item', id: 4, topic: 'git' },
      DAY
    );
    expect(one.kind === 'ok' && one.currentId).toBe(4);
    expect(one.kind === 'ok' && one.viewer?.total).toBe(3);
  });

  it('크게 보기는 전체 범위의 그날 순서로 이전 · 다음, 같은 주제에서 자기는 뺀다', () => {
    const ordered = scopeOrder(humors, DAY, null).map((h) => h.id);
    const id = ordered[2];
    const r = resolveHumorPage(list, 'ko', { kind: 'full', id }, DAY);
    expect(r.kind).toBe('ok');
    if (r.kind !== 'ok' || !r.full) return;
    expect(r.viewer).toBeNull();
    expect(r.full.prevId).toBe(ordered[1]);
    expect(r.full.nextId).toBe(ordered[3]);
    expect(r.full.firstId).toBe(ordered[0]);
    expect(r.full.same.map((h) => h.id)).not.toContain(id);
  });

  it('범위: 주제 화면 · ?topic 이면 그 주제, 크게 보기 · 첫 화면은 전체', () => {
    expect(scopeTopicOf({ kind: 'topic', topic: 'git' })).toBe('GIT');
    expect(scopeTopicOf({ kind: 'item', id: 1, topic: 'cat' })).toBe('CAT');
    expect(scopeTopicOf({ kind: 'item', id: 1, topic: null })).toBeNull();
    expect(scopeTopicOf({ kind: 'full', id: 1 })).toBeNull();
    expect(scopeTopicOf({ kind: 'home' })).toBeNull();
  });
});
