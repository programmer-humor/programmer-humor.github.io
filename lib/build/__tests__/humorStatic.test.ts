import fs from 'fs';
import os from 'os';
import path from 'path';

import { humorSlugs, liveTopicSlugs, readHumorDetail, readHumorList } from 'lib/build/humorStatic';
import { HUMOR_TOPICS } from 'lib/utils/humor/topics';
import { HumorListItem, HumorListResponse, HumorTopic } from 'model/humor';

const item = (id: number, topics: HumorTopic[]): HumorListItem => ({
  id, title: `t${id}`, thumb_url: '', image_count: 1, topics,
});
const list = (humors: HumorListItem[]): HumorListResponse => ({
  total: humors.length,
  // 건수는 일부러 틀리게 준다: KOREA 를 가진 유머는 없다
  topics: [{ topic: 'KOREA', count: 1 }, { topic: 'WORK', count: 2 }, { topic: 'GIT', count: 1 }],
  humors,
});

describe('정적 페이지로 만들 주소', () => {
  const sample = list([item(3, ['GIT', 'WORK']), item(12, ['WORK'])]);

  it('주제는 유머가 실제로 가진 것만, 주제 표 순서로', () => {
    const slugs = liveTopicSlugs(sample);
    expect(slugs).toEqual(HUMOR_TOPICS.map((t) => t.slug).filter((s) => s === 'work' || s === 'git'));
    expect(slugs).not.toContain('korea');
  });

  it('첫 화면 · 주제 · 유머마다 넘겨 보기와 크게 보기', () => {
    expect(humorSlugs(sample)).toEqual([
      [],
      ...liveTopicSlugs(sample).map((slug) => ['topics', slug]),
      ['3'], ['3', 'full'],
      ['12'], ['12', 'full'],
    ]);
  });

  it('유머가 없으면 첫 화면만', () => {
    expect(humorSlugs(list([]))).toEqual([[]]);
  });

  it('데이터 파일을 읽고, 없으면 받는 명령을 알려 주며 던진다', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'humor-static-'));
    expect(() => readHumorList('ko', root)).toThrow('npm run data');
    fs.mkdirSync(path.join(root, 'public/data/humor/ko'), { recursive: true });
    fs.writeFileSync(path.join(root, 'public/data/humor/ko/list.json'), JSON.stringify(sample));
    fs.writeFileSync(path.join(root, 'public/data/humor/ko/3.json'), JSON.stringify({ id: 3 }));
    expect(readHumorList('ko', root).humors).toHaveLength(2);
    expect(readHumorDetail(3, 'ko', root).id).toBe(3);
    expect(() => readHumorDetail(12, 'ko', root)).toThrow('12');
  });
});
