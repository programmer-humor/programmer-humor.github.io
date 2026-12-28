import {
  humorDay,
  scopeOrder,
  seededShuffle,
  seedHash,
} from 'lib/utils/humor/order';
import { HumorTopic } from 'model/humor';

// 시안(m06-one.html · shared.js)의 43건. data.js 가 쓰는 순서(회차 → 번호 내림차순)
const MOCKUP_INPUT = [
  143, 142, 141, 140, 139, 138, 137, 136, 135, 134, 133, 132, 131, 130, 129,
  128, 127, 126, 125, 124, 123, 122, 121, 120, 119, 118, 117, 116, 115, 114,
  113, 112, 111, 110, 109, 108, 107, 106, 105, 104, 103, 102, 101,
];
// 시안의 DH.shuffle(DH.items, 'ph-2026-12-04') 결과(시안 코드를 그대로 돌려 받아 둔 값)
const MOCKUP_ALL_1204 = [
  124, 136, 138, 129, 108, 125, 118, 117, 139, 132, 123, 126, 143, 114, 120,
  131, 101, 112, 105, 121, 102, 133, 141, 111, 110, 134, 103, 128, 127, 119,
  106, 116, 109, 135, 140, 115, 104, 130, 122, 113, 107, 137, 142,
];
// 목록 API 순서(id 오름차순)로 넣었을 때의 2026-12-04 하루치(시안 코드로 받아 둔 값)
const ASC_ALL_1204 = [
  120, 108, 106, 115, 136, 119, 126, 127, 105, 112, 121, 118, 101, 130, 124,
  113, 143, 132, 139, 123, 142, 111, 103, 133, 134, 110, 141, 116, 117, 125,
  138, 128, 135, 109, 104, 129, 140, 114, 122, 131, 137, 107, 102,
];

const item = (id: number, topics: HumorTopic[] = ['WORK']) => ({ id, topics });

describe('오늘의 순서', () => {
  it('씨앗 해시는 시안의 FNV-1a 와 같다', () => {
    expect(seedHash('')).toBe(2166136261);
    expect(seedHash('ph-2026-12-04')).toBe(seedHash('ph-2026-12-04'));
    expect(seedHash('a')).not.toBe(seedHash('b'));
  });

  it('시안과 같은 입력에 시안과 같은 순서를 낸다', () => {
    const items = MOCKUP_INPUT.map((id) => item(id));
    expect(seededShuffle(items, 'ph-2026-12-04').map((h) => h.id)).toEqual(
      MOCKUP_ALL_1204
    );
  });

  it('목록 API 순서(id 오름차순)의 하루치가 고정돼 있다', () => {
    const items = MOCKUP_INPUT.slice()
      .sort((a, b) => a - b)
      .map((id) => item(id));
    expect(scopeOrder(items, '2026-12-04', null).map((h) => h.id)).toEqual(
      ASC_ALL_1204
    );
  });

  it('같은 날은 같은 순서, 날짜가 다르면 다른 순서', () => {
    const items = MOCKUP_INPUT.map((id) => item(id));
    const a = scopeOrder(items, '2026-12-04', null).map((h) => h.id);
    expect(scopeOrder(items, '2026-12-04', null).map((h) => h.id)).toEqual(a);
    expect(scopeOrder(items, '2026-12-05', null).map((h) => h.id)).not.toEqual(
      a
    );
  });

  it('원본 배열을 바꾸지 않고, 빠지거나 겹치는 것이 없다', () => {
    const items = MOCKUP_INPUT.map((id) => item(id));
    const copy = items.map((h) => h.id);
    const out = seededShuffle(items, 'x');
    expect(items.map((h) => h.id)).toEqual(copy);
    expect(out.map((h) => h.id).sort()).toEqual(copy.slice().sort());
  });

  it('주제는 주제의 씨앗으로 섞은 뒤 그 주제만 남긴다(시안의 ph-one-{slug}{날짜})', () => {
    const items = [
      item(1, ['GIT']),
      item(2, ['WORK']),
      item(3, ['GIT', 'AI']),
      item(4, ['AI']),
      item(5, ['GIT']),
    ];
    const out = scopeOrder(items, '2026-12-04', 'GIT').map((h) => h.id);
    const expected = seededShuffle(items, 'ph-one-git2026-12-04')
      .filter((h) => h.topics.includes('GIT'))
      .map((h) => h.id);
    expect(out).toEqual(expected);
    expect(out.sort()).toEqual([1, 3, 5]);
  });

  it('한국 시간 날짜만 뗀다', () => {
    expect(humorDay('2026-12-04T23:59')).toBe('2026-12-04');
  });
});
