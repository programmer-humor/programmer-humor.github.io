import {
  HUMOR_TOPICS,
  humorTopicBySlug,
  humorTopicInfo,
  humorTopicName,
  readHumorTopics,
  visibleTopicCounts,
} from 'lib/utils/humor/topics';

describe('유머 주제', () => {
  it('15가지가 설계 11절의 순서대로 있다', () => {
    expect(HUMOR_TOPICS.map((t) => t.topic)).toEqual([
      'WORK',
      'CAREER',
      'COMIC',
      'KOREA',
      'AI',
      'GIT',
      'DEPLOY',
      'QA',
      'LANG',
      'DB',
      'CAT',
      'CS',
      'UI',
      'TOOLS',
      'ETC',
    ]);
  });

  it('주소의 말은 소문자 enum 이름이고 왕복한다', () => {
    for (const t of HUMOR_TOPICS) {
      expect(t.slug).toBe(t.topic.toLowerCase());
      expect(humorTopicBySlug(t.slug)).toBe(t);
      expect(humorTopicInfo(t.topic)).toBe(t);
    }
    expect(new Set(HUMOR_TOPICS.map((t) => t.slug)).size).toBe(15);
    expect(humorTopicBySlug('GIT')).toBeNull();
    expect(humorTopicBySlug('nope')).toBeNull();
  });

  it('화면 글자', () => {
    expect(humorTopicName('KOREA', 'ko')).toBe('한국 한정');
    expect(humorTopicName('KOREA', 'en')).toBe('Only in Korea');
    expect(humorTopicName('ETC', 'ko')).toBe('기타');
  });

  it('응답의 주제는 아는 값만 순서대로 한 번씩', () => {
    expect(readHumorTopics(['LANG', 'NOPE', 'CS', 'LANG'])).toEqual([
      'LANG',
      'CS',
    ]);
    expect(readHumorTopics(null)).toEqual([]);
  });

  it('왼쪽 목록에는 0건인 주제를 그리지 않는다(기타 · 영어의 한국 한정)', () => {
    const rows = visibleTopicCounts([
      { topic: 'KOREA', count: 0 },
      { topic: 'GIT', count: 2 },
      { topic: 'WORK', count: 3 },
      { topic: 'ETC', count: 0 },
    ]);
    expect(rows.map((r) => [r.info.topic, r.count])).toEqual([
      ['WORK', 3],
      ['GIT', 2],
    ]);
  });
});
