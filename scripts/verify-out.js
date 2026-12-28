// 배포 전에 out/ 을 점검한다. 어긋난 것이 있으면 종료 코드 1: npm run build
const fs = require('fs');
const path = require('path');

const config = require('../site.config.json');
const { checkHtml, checkSite } = require('./lib/verifyOut');

const ROOT = path.join(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'out');

/** @param {string} relPath */
const readOut = (relPath) => fs.readFileSync(path.join(OUT_DIR, relPath), 'utf8');

/** @returns {string[]} out/ 기준의 파일 경로(/ 로 잇는다) */
const findFiles = () =>
  fs
    .readdirSync(OUT_DIR, { recursive: true, encoding: 'utf8' })
    .filter((file) => fs.statSync(path.join(OUT_DIR, file)).isFile())
    .map((file) => file.split(path.sep).join('/'));

/**
 * @param {import('../model/humor').HumorLang} lang
 * @returns {number[]} 목록에 있는 유머의 번호
 */
function listIds(lang) {
  const file = path.join(ROOT, 'public/data/humor', lang, 'list.json');
  /** @type {import('../model/humor').HumorListResponse} */
  const list = JSON.parse(fs.readFileSync(file, 'utf8'));
  return list.humors.map(({ id }) => id);
}

function main() {
  if (!fs.existsSync(OUT_DIR)) throw new Error('없습니다: out (npm run build 로 만듭니다)');
  const files = findFiles();
  const htmlFiles = files.filter((file) => file.endsWith('.html'));
  const problems = [
    ...htmlFiles.flatMap((file) => checkHtml(file, readOut(file), config)),
    ...checkSite({ files, read: readOut, lists: { ko: listIds('ko'), en: listIds('en') } }, config),
  ];
  if (problems.length === 0) {
    console.log(`산출물 점검 통과: HTML ${htmlFiles.length}개`);
    return;
  }
  for (const problem of problems) console.error(problem);
  console.error(`산출물 점검 실패: 어긋난 것 ${problems.length}개`);
  process.exitCode = 1;
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
