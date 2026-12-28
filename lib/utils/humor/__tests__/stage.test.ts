import { imageAlt, stageKind, touchesFrame } from 'lib/utils/humor/stage';
import {
  dragOffset,
  isHorizontalDrag,
  settlePage,
  wheelPage,
} from 'lib/utils/humor/swipe';
import { railSnapTarget } from 'lib/utils/humor/rail';
import { addId, parseIdList, readIds, toggleId } from 'lib/utils/humor/storage';
import {
  clampIndexPage,
  indexPageCount,
  indexPageNumbers,
  indexPageOf,
  indexPageRange,
} from 'lib/utils/humor/paging';

describe('이미지 틀', () => {
  it('가로 360px 보다 작으면 작은 이미지(늘리지 않는다)', () => {
    expect(stageKind({ width: 359, height: 300 }).small).toBe(true);
    expect(stageKind({ width: 360, height: 300 }).small).toBe(false);
  });

  it('세로가 가로의 1.45배를 넘으면 긴 이미지, 가로는 560px 까지', () => {
    expect(stageKind({ width: 1000, height: 1450 }).tall).toBe(false);
    const tall = stageKind({ width: 1000, height: 1451 });
    expect(tall.tall).toBe(true);
    expect(tall.maxWidth).toBe(560);
    expect(stageKind({ width: 400, height: 900 }).maxWidth).toBe(400);
    expect(stageKind({ width: 900, height: 600 }).maxWidth).toBe(1350);
  });

  it('틀에 닿았는가(1px 은 반올림 차이)', () => {
    expect(
      touchesFrame({ width: 799, height: 300 }, { width: 800, height: 600 })
    ).toBe(true);
    expect(
      touchesFrame({ width: 500, height: 599 }, { width: 800, height: 600 })
    ).toBe(true);
    expect(
      touchesFrame({ width: 500, height: 400 }, { width: 800, height: 600 })
    ).toBe(false);
  });

  it('alt 는 제목, 여러 장이면 (2/3)', () => {
    expect(imageAlt('제목', 0, 1)).toBe('제목');
    expect(imageAlt('제목', 1, 3)).toBe('제목 (2/3)');
  });
});

describe('여러 장 넘기기', () => {
  it('가로로 6px 넘게, 세로보다 1.2배 넘게 움직여야 끌기', () => {
    expect(isHorizontalDrag(5, 0)).toBe(false);
    expect(isHorizontalDrag(12, 10)).toBe(true);
    expect(isHorizontalDrag(11, 10)).toBe(false);
  });

  it('40px 넘게 끌면 넘어가고, 끝에서는 멈춘다', () => {
    expect(settlePage(-41, 0, 2)).toBe(1);
    expect(settlePage(-40, 0, 2)).toBe(0);
    expect(settlePage(41, 1, 2)).toBe(0);
    expect(settlePage(41, 0, 2)).toBe(0);
    expect(settlePage(-80, 2, 2)).toBe(2);
  });

  it('더 넘길 것이 없는 쪽으로는 조금만 끌려 온다', () => {
    expect(dragOffset(100, 0, 2)).toBeCloseTo(22);
    expect(dragOffset(-100, 2, 2)).toBeCloseTo(-22);
    expect(dragOffset(-100, 0, 2)).toBe(-100);
  });

  it('트랙패드는 옆으로 50 넘게 모이면 한 장', () => {
    expect(wheelPage(51, 0, 2)).toBe(1);
    expect(wheelPage(50, 0, 2)).toBeNull();
    expect(wheelPage(-60, 0, 2)).toBeNull();
    expect(wheelPage(-60, 1, 2)).toBe(0);
  });
});

describe('카드 줄 맞춰 서기', () => {
  const offsets = [0, 274, 548, 822, 1096];
  const max = 900;

  it('40px 보다 덜 끌면 제자리', () => {
    expect(railSnapTarget(offsets, 274, 300, max)).toBe(274);
    expect(railSnapTarget(offsets, 274, 240, max)).toBe(274);
  });

  it('앞으로 끌면 지나간 다음 카드, 뒤로 끌면 그 앞 카드', () => {
    expect(railSnapTarget(offsets, 0, 60, max)).toBe(274);
    expect(railSnapTarget(offsets, 274, 330, max)).toBe(548);
    expect(railSnapTarget(offsets, 548, 500, max)).toBe(274);
    expect(railSnapTarget(offsets, 274, 200, max)).toBe(0);
  });

  it('끝에서는 끝까지 민 자리', () => {
    expect(railSnapTarget(offsets, 822, 880, max)).toBe(900);
    expect(railSnapTarget([], 0, 100, max)).toBe(0);
  });
});

describe('브라우저 기록', () => {
  const memory = () => {
    const data: Record<string, string> = {};
    return {
      getItem: (k: string) => (k in data ? data[k] : null),
      setItem: (k: string, v: string) => {
        data[k] = v;
      },
    };
  };

  it('저장값은 양의 정수만, 겹치지 않게', () => {
    expect(parseIdList('[1, "2", 2, -3, 0, 1.5, "x"]')).toEqual([1, 2]);
    expect(parseIdList('{')).toEqual([]);
    expect(parseIdList('{"a":1}')).toEqual([]);
    expect(parseIdList(null)).toEqual([]);
  });

  it('더하기 · 토글', () => {
    const store = memory();
    addId('ph-seen', 3, store);
    addId('ph-seen', 3, store);
    addId('ph-seen', 5, store);
    expect(readIds('ph-seen', store)).toEqual([3, 5]);
    expect(toggleId('ph-lol', 7, store)).toBe(true);
    expect(readIds('ph-lol', store)).toEqual([7]);
    expect(toggleId('ph-lol', 7, store)).toBe(false);
    expect(readIds('ph-lol', store)).toEqual([]);
  });
});

describe('전체 목록 쪽', () => {
  it('15개씩, 지금 장이 든 쪽', () => {
    expect(indexPageCount(43)).toBe(3);
    expect(indexPageCount(0)).toBe(1);
    expect(indexPageOf(14)).toBe(0);
    expect(indexPageOf(15)).toBe(1);
    expect(indexPageRange(2, 43)).toEqual({ from: 30, to: 43 });
    expect(clampIndexPage(9, 43)).toBe(2);
  });

  it('번호는 지금 쪽을 가운데에 두고 5개까지', () => {
    expect(indexPageNumbers(0, 43)).toEqual([0, 1, 2]);
    expect(indexPageNumbers(5, 150)).toEqual([3, 4, 5, 6, 7]);
    expect(indexPageNumbers(9, 150)).toEqual([5, 6, 7, 8, 9]);
  });
});
