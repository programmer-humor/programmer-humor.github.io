import { moreState, pageWindow } from 'lib/utils/host/paging';

describe('pageWindow', () => {
  const cases: [number, number, number[]][] = [
    [0, 0, []],
    [0, 1, [0]],
    [0, 3, [0, 1, 2]],
    [0, 9, [0, 1, 2, 3, 4]],
    [2, 9, [0, 1, 2, 3, 4]],
    [4, 9, [2, 3, 4, 5, 6]],
    [8, 9, [4, 5, 6, 7, 8]],
    [20, 9, [4, 5, 6, 7, 8]],
    [-3, 9, [0, 1, 2, 3, 4]],
  ];
  cases.forEach(([current, total, expected]) => {
    it(`${total}쪽 중 ${current}쪽 → ${expected.join(',') || '없음'}`, () => {
      expect(pageWindow(current, total)).toEqual(expected);
    });
  });
});

describe('moreState', () => {
  it('받은 수/총수와 더 받을 것이 있는지', () => {
    expect(moreState(20, 214)).toEqual({ hasMore: true, label: '20/214' });
    expect(moreState(214, 214)).toEqual({ hasMore: false, label: '214/214' });
  });

  it('받은 수가 총수를 넘으면 총수에 맞춘다', () => {
    expect(moreState(25, 24)).toEqual({ hasMore: false, label: '24/24' });
  });

  it('0건', () => {
    expect(moreState(0, 0)).toEqual({ hasMore: false, label: '0/0' });
  });
});
