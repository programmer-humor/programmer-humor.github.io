import { buildSitemapXml, robotsTxt, sitemapUrls } from 'scripts/lib/sitemap';

const S = 'https://programmer-humor.github.io';
const paths = [
  'index.html', '404.html', 'humor/index.html', 'googlee4e66f52d37b17c7.html',
  'humor/ko/index.html', 'humor/en/index.html',
  'humor/ko/topics/work/index.html', 'humor/ko/topics/korea/index.html', 'humor/en/topics/work/index.html',
  'humor/ko/2/index.html', 'humor/ko/2/full/index.html',
  'humor/ko/1/index.html', 'humor/ko/1/full/index.html',
  'humor/en/1/index.html', 'humor/en/1/full/index.html',
  'humor/ko/3/index.html',
];
const updates = [
  { id: 1, update_date: '2026-12-01T10:00:00' },
  { id: 2, update_date: '' },
  { id: 3, update_date: '어제' },
];
const urls = sitemapUrls(paths, updates, S);
const alt = (lang: string, href: string) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`;

describe('sitemap', () => {
  it('첫 화면 · 주제 · 유머만, 정해진 순서로', () => {
    expect(urls.map((u) => /<loc>([^<]*)<\/loc>/.exec(u)?.[1])).toEqual([
      `${S}/humor/ko/`, `${S}/humor/en/`,
      `${S}/humor/ko/topics/korea/`, `${S}/humor/ko/topics/work/`, `${S}/humor/en/topics/work/`,
      `${S}/humor/ko/1/`, `${S}/humor/en/1/`, `${S}/humor/ko/2/`, `${S}/humor/ko/3/`,
    ]);
  });

  it('두 언어 첫 화면은 서로를 가리키고 x-default 는 영어 첫 화면', () => {
    const home = alt('ko', `${S}/humor/ko/`) + alt('en', `${S}/humor/en/`) + alt('x-default', `${S}/humor/en/`);
    expect(urls[0]).toBe(`<url><loc>${S}/humor/ko/</loc><changefreq>weekly</changefreq>${home}</url>`);
    expect(urls[1]).toBe(`<url><loc>${S}/humor/en/</loc><changefreq>weekly</changefreq>${home}</url>`);
  });

  it('주제는 hreflang 없이', () => {
    expect(urls[2]).toBe(`<url><loc>${S}/humor/ko/topics/korea/</loc><changefreq>weekly</changefreq></url>`);
  });

  it('두 언어에 나오는 유머는 두 주소 모두 내고 서로를 가리킨다(x-default 는 영어)', () => {
    const both = alt('ko', `${S}/humor/ko/1/`) + alt('en', `${S}/humor/en/1/`) + alt('x-default', `${S}/humor/en/1/`);
    expect(urls[5]).toBe(`<url><loc>${S}/humor/ko/1/</loc><lastmod>2026-12-01</lastmod>${both}</url>`);
    expect(urls[6]).toBe(`<url><loc>${S}/humor/en/1/</loc><lastmod>2026-12-01</lastmod>${both}</url>`);
  });

  it('날짜가 비었거나 형식이 다르면 lastmod 만 뺀다', () => {
    expect(urls[7]).toBe(`<url><loc>${S}/humor/ko/2/</loc></url>`);
    expect(urls[8]).toBe(`<url><loc>${S}/humor/ko/3/</loc></url>`);
  });

  it('sitemap 은 xhtml 이름공간을 선언하고, robots 는 sitemap 을 가리킨다', () => {
    const xml = buildSitemapXml(urls);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">');
    expect(xml).toContain(urls[0]);
    expect(robotsTxt(S)).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${S}/sitemap.xml\n`);
  });
});
