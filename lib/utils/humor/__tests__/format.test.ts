import {
  humorAddedLabel,
  humorCountLabel,
  humorDateLabel,
} from 'lib/utils/humor/format';

describe('화면 글자', () => {
  it('건수', () => {
    expect(humorCountLabel('ko', 43)).toBe('43장');
    expect(humorCountLabel('en', 43)).toBe('43 posts');
    expect(humorCountLabel('en', 1)).toBe('1 post');
  });

  it('날짜는 월 · 일만, 읽을 수 없으면 null', () => {
    expect(humorDateLabel('ko', '2026-12-10')).toBe('12월 10일');
    expect(humorDateLabel('en', '2026-01-05T09:00:00')).toBe('Jan 5');
    expect(humorDateLabel('ko', '')).toBeNull();
    expect(humorDateLabel('ko', '2026-13-01')).toBeNull();
  });

  it('크게 보기 제목 아래: 올린 날 · 이미지가 둘 이상이면 장 수', () => {
    expect(humorAddedLabel('ko', '2026-12-10', 3)).toBe(
      '12월 10일에 올라옴 · 이미지 3장'
    );
    expect(humorAddedLabel('en', '2026-12-10', 1)).toBe('Added Dec 10');
    expect(humorAddedLabel('en', 'x', 2)).toBe('2 images');
  });
});
