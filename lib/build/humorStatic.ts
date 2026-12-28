// 빌드용 유머 데이터 읽기. fs 를 쓰므로 getStaticPaths · getStaticProps 안에서만 부른다(브라우저에서는 lib/api/humor).
import fs from 'fs';
import path from 'path';

import { HUMOR_TOPICS } from 'lib/utils/humor/topics';
import { HumorDetail, HumorLang, HumorListResponse } from 'model/humor';

const readJson = <T>(rootDir: string, lang: HumorLang, name: string): T => {
  const file = path.join(rootDir, 'public/data/humor', lang, name);
  if (!fs.existsSync(file)) {
    throw new Error(
      `유머 데이터 파일이 없다: ${file} — 먼저 npm run data 로 받는다`
    );
  }
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
};

export const readHumorList = (
  lang: HumorLang,
  rootDir: string = process.cwd()
): HumorListResponse => readJson(rootDir, lang, 'list.json');

export const readHumorDetail = (
  id: number,
  lang: HumorLang,
  rootDir: string = process.cwd()
): HumorDetail => readJson(rootDir, lang, `${id}.json`);

// 유머가 실제로 가진 주제만, 주제 표의 순서로. 응답의 건수(list.topics)는 믿지 않는다
export const liveTopicSlugs = (list: HumorListResponse): string[] => {
  const live = new Set(list.humors.flatMap((humor) => humor.topics));
  return HUMOR_TOPICS.filter((info) => live.has(info.topic)).map(
    (info) => info.slug
  );
};

// /humor/{lang}/ 아래에 만들 주소 조각: 첫 화면 · 주제 · 유머마다 넘겨 보기와 크게 보기
export const humorSlugs = (list: HumorListResponse): string[][] => [
  [],
  ...liveTopicSlugs(list).map((slug) => ['topics', slug]),
  ...list.humors.flatMap(({ id }) => [[String(id)], [String(id), 'full']]),
];
