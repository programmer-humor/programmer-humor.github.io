// next build 뒤에 out/ 에 sitemap.xml · robots.txt · .nojekyll 을 적는다: npm run build
const fs = require('fs');
const path = require('path');

const { siteUrl } = require('../site.config.json');
const { buildSitemapXml, robotsTxt, sitemapUrls } = require('./lib/sitemap');

const ROOT = path.join(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'out');
const UPDATES_FILE = path.join(ROOT, 'build-data/humor-sitemap.json');

/**
 * @param {string} dir
 * @returns {string[]} dir 기준의 .html 경로(/ 로 잇는다)
 */
const findHtml = (dir) =>
  fs
    .readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.html'))
    .map((file) => file.split(path.sep).join('/'));

function main() {
  for (const needed of [OUT_DIR, UPDATES_FILE]) {
    if (!fs.existsSync(needed)) throw new Error(`없습니다: ${path.relative(ROOT, needed)} (npm run build 로 만듭니다)`);
  }
  const updates = JSON.parse(fs.readFileSync(UPDATES_FILE, 'utf8'));
  const urls = sitemapUrls(findHtml(OUT_DIR), updates, siteUrl);
  fs.writeFileSync(path.join(OUT_DIR, 'sitemap.xml'), buildSitemapXml(urls));
  fs.writeFileSync(path.join(OUT_DIR, 'robots.txt'), robotsTxt(siteUrl));
  // GitHub Pages 가 _next/ 처럼 _ 로 시작하는 폴더를 빼지 않게 한다
  fs.writeFileSync(path.join(OUT_DIR, '.nojekyll'), '');
  console.log(`sitemap: 주소 ${urls.length}개`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
