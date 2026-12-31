// 만들어진 HTML 경로로 sitemap.xml · robots.txt 의 내용을 만든다. 파일 쓰기는 scripts/postbuild.js

/**
 * @typedef {import('../../model/humor').HumorLang} HumorLang
 * @typedef {{ id: number, update_date: string }} SitemapRow
 */

/** @type {HumorLang[]} */
const LANGS = ['ko', 'en'];

const TOPIC_HTML = /^humor\/(ko|en)\/topics\/([^/]+)\/index\.html$/;
const HUMOR_HTML = /^humor\/(ko|en)\/(\d+)\/index\.html$/;
const LASTMOD = /^\d{4}-\d{2}-\d{2}/;

/**
 * 같은 내용의 다른 언어 주소. 화면의 <link rel="alternate"> 와 같은 묶음을 쓴다
 * @param {string} ko
 * @param {string} en
 * @param {string} xDefault
 * @returns {string}
 */
const alternateLinks = (ko, en, xDefault) =>
  [['ko', ko], ['en', en], ['x-default', xDefault]]
    .map(([lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`)
    .join('');

/**
 * 첫 화면 → 주제 → 유머 순서의 <url> 줄. htmlPaths 는 out/ 기준 경로이고, 거기 없는 주소는 내지 않는다
 * @param {string[]} htmlPaths
 * @param {SitemapRow[]} updates
 * @param {string} siteUrl
 * @returns {string[]}
 */
function sitemapUrls(htmlPaths, updates, siteUrl) {
  const made = new Set(htmlPaths);
  const updateDates = new Map(updates.map(({ id, update_date }) => [id, update_date]));

  /** @param {HumorLang} lang */
  const homeUrl = (lang) => `${siteUrl}/humor/${lang}/`;
  const homeAlternates = alternateLinks(homeUrl('ko'), homeUrl('en'), homeUrl('en'));
  const homes = LANGS.filter((lang) => made.has(`humor/${lang}/index.html`)).map(
    (lang) => `<url><loc>${homeUrl(lang)}</loc><changefreq>weekly</changefreq>${homeAlternates}</url>`
  );

  const topicPages = htmlPaths.flatMap((file) => {
    const match = TOPIC_HTML.exec(file);
    return match ? [{ lang: match[1], slug: match[2] }] : [];
  });
  const topics = LANGS.flatMap((lang) =>
    topicPages
      .filter((page) => page.lang === lang)
      .map(({ slug }) => slug)
      .sort()
      .map((slug) => `<url><loc>${homeUrl(lang)}topics/${slug}/</loc><changefreq>weekly</changefreq></url>`)
  );

  const ids = new Set(
    htmlPaths.flatMap((file) => {
      const match = HUMOR_HTML.exec(file);
      return match ? [Number(match[2])] : [];
    })
  );
  const humors = [...ids]
    .sort((a, b) => a - b)
    .flatMap((id) => {
      const langs = LANGS.filter((lang) => made.has(`humor/${lang}/${id}/index.html`));
      const [ko, en] = LANGS.map((lang) => `${homeUrl(lang)}${id}/`);
      const alternates = langs.length === LANGS.length ? alternateLinks(ko, en, en) : '';
      const updateDate = updateDates.get(id);
      const lastmod =
        typeof updateDate === 'string' && LASTMOD.test(updateDate)
          ? `<lastmod>${updateDate.slice(0, 10)}</lastmod>`
          : '';
      return langs.map((lang) => `<url><loc>${homeUrl(lang)}${id}/</loc>${lastmod}${alternates}</url>`);
    });

  return [...homes, ...topics, ...humors];
}

/**
 * @param {string[]} urls sitemapUrls 가 만든 <url> 줄
 * @returns {string}
 */
const buildSitemapXml = (urls) =>
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
  `${urls.join('\n')}\n</urlset>\n`;

/**
 * @param {string} siteUrl
 * @returns {string}
 */
const robotsTxt = (siteUrl) => `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;

module.exports = { sitemapUrls, buildSitemapXml, robotsTxt };
