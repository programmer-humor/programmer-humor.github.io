import { buildHumorMeta, HUMOR_HOME_DESCRIPTION } from 'lib/seo/humorMeta';
import { SITE_URL } from 'lib/seo/site';
import { HumorDetail } from 'model/humor';

const humor = (
  over: Partial<HumorDetail> = {}
): Pick<
  HumorDetail,
  'id' | 'title' | 'description' | 'image_lang' | 'images' | 'topics'
> => ({
  id: 143,
  title: '금요일 배포',
  description: '금요일 오후 다섯 시에 배포하면 주말이 사라진다.',
  image_lang: 'EN',
  images: [{ url: 'https://img.example/143-1.jpg', width: 800, height: 600 }],
  topics: ['DEPLOY', 'WORK'],
  ...over,
});

describe('buildHumorMeta', () => {
  it('유머 하나: canonical 은 자기 주소, 두 언어에 나오면 ko · en · x-default(영어)', () => {
    const meta = buildHumorMeta(
      'ko',
      { kind: 'item', id: 143, topic: null },
      humor()
    );
    expect(meta.canonical).toBe(`${SITE_URL}/humor/ko/143/`);
    expect(meta.title).toBe('금요일 배포 — Programmer Humor');
    expect(meta.ogType).toBe('article');
    expect(meta.ogImage).toBe('https://img.example/143-1.jpg');
    expect(meta.alternates).toEqual([
      { hrefLang: 'ko', href: `${SITE_URL}/humor/ko/143/` },
      { hrefLang: 'en', href: `${SITE_URL}/humor/en/143/` },
      { hrefLang: 'x-default', href: `${SITE_URL}/humor/en/143/` },
    ]);
  });

  it('한국어 이미지 유머(한국어에만 나옴)에는 hreflang 을 넣지 않는다', () => {
    const meta = buildHumorMeta(
      'ko',
      { kind: 'item', id: 143, topic: null },
      humor({ image_lang: 'KO' })
    );
    expect(meta.alternates).toEqual([]);
  });

  it('?topic= · 크게 보기의 canonical 은 대표 주소', () => {
    expect(
      buildHumorMeta('en', { kind: 'item', id: 143, topic: 'deploy' }, humor())
        .canonical
    ).toBe(`${SITE_URL}/humor/en/143/`);
    expect(
      buildHumorMeta('en', { kind: 'full', id: 143 }, humor()).canonical
    ).toBe(`${SITE_URL}/humor/en/143/`);
  });

  it('빵 부스러기: 첫 화면 › 대표 주제 › 제목', () => {
    const meta = buildHumorMeta(
      'en',
      { kind: 'item', id: 143, topic: null },
      humor()
    );
    const names = (
      meta.breadcrumb?.itemListElement as { name: string; item: string }[]
    ).map((s) => [s.name, s.item]);
    expect(names).toEqual([
      ['Programmer Humor', `${SITE_URL}/humor/en/`],
      ['Shipping', `${SITE_URL}/humor/en/topics/deploy/`],
      ['금요일 배포', `${SITE_URL}/humor/en/143/`],
    ]);
  });

  it('긴 설명은 150자로 자르고 줄바꿈을 한 칸으로', () => {
    const long = `${'가'.repeat(100)}\n\n${'나'.repeat(100)}`;
    const meta = buildHumorMeta(
      'ko',
      { kind: 'item', id: 143, topic: null },
      humor({ description: long })
    );
    expect(meta.description.length).toBe(150);
    expect(meta.description.endsWith('…')).toBe(true);
    expect(meta.description).not.toContain('\n');
  });

  it('첫 화면: x-default 는 영어 첫 화면, 주제 화면은 hreflang 없이 자기 자신이 canonical', () => {
    const home = buildHumorMeta('en', { kind: 'home' }, null);
    expect(home.canonical).toBe(`${SITE_URL}/humor/en/`);
    expect(home.description).toBe(HUMOR_HOME_DESCRIPTION.en);
    expect(home.ogLocale).toBe('en_US');
    expect(home.alternates).toEqual([
      { hrefLang: 'ko', href: `${SITE_URL}/humor/ko/` },
      { hrefLang: 'en', href: `${SITE_URL}/humor/en/` },
      { hrefLang: 'x-default', href: `${SITE_URL}/humor/en/` },
    ]);
    const topic = buildHumorMeta('ko', { kind: 'topic', topic: 'git' }, null);
    expect(topic.canonical).toBe(`${SITE_URL}/humor/ko/topics/git/`);
    expect(topic.title).toBe('Git 유머 — Programmer Humor');
    expect(topic.alternates).toEqual([]);
  });
});
