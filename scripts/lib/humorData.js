// 빌드에 쓸 유머 데이터를 API 에서 받아 파일로 적는다. 실행은 scripts/fetch-humor-data.js
const fs = require('fs');
const path = require('path');

/**
 * @typedef {import('../../model/humor').HumorLang} HumorLang
 * @typedef {import('../../model/humor').HumorListItem} HumorListItem
 * @typedef {import('../../model/humor').HumorListResponse} HumorListResponse
 * @typedef {import('../../model/humor').HumorDetail} HumorDetail
 * @typedef {{ status: number, data?: unknown }} Reply
 * @typedef {{ fetchJson: (path: string) => Promise<Reply>, wait: (ms: number) => Promise<void> }} Api
 * @typedef {{ id: number, update_date: string }} SitemapRow
 * @typedef {{ ko: number[], en: number[] }} Dropped 상세가 404 라 목록에서 뺀 유머의 id
 * @typedef {{
 *   lists: { ko: HumorListResponse, en: HumorListResponse },
 *   details: { ko: HumorDetail[], en: HumorDetail[] },
 *   sitemap: SitemapRow[],
 *   dropped: Dropped,
 * }} HumorData
 */

const API_PATH = '/front/v2/dev-humors';
const MAX_TRIES = 3;
// 목록과 상세를 받는 사이에 숨긴 한두 건만 뺀다. 더 많으면 상세 API 의 장애로 본다
const MAX_DROPPED_PER_LANG = 2;
// 상세를 한 번에 함께 받는 수. 운영 서버라 크게 올리지 않는다
const DETAIL_CONCURRENCY = 5;

/** @type {HumorLang[]} */
const LANGS = ['ko', 'en'];

/**
 * 200 이 올 때까지 세 번까지 받는다. allow404 면 404 도 답으로 보고 바로 돌려준다
 * @param {Api} api
 * @param {string} url
 * @param {{ allow404?: boolean }} [options]
 * @returns {Promise<Reply>}
 */
async function request({ fetchJson, wait }, url, { allow404 = false } = {}) {
  let reason = '';
  for (let tries = 1; tries <= MAX_TRIES; tries += 1) {
    try {
      const reply = await fetchJson(url);
      if (reply.status === 200 || (allow404 && reply.status === 404)) return reply;
      reason = `HTTP ${reply.status}`;
    } catch (error) {
      reason = error instanceof Error ? error.message : String(error);
    }
    if (tries < MAX_TRIES) await wait(1000 * tries);
  }
  throw new Error(`API 를 받지 못했습니다: ${url} (${reason})`);
}

/**
 * limit 개씩 함께 처리하고 결과를 items 순서대로 돌려준다. 하나가 던지면 남은 것은 시작하지 않고 던진다
 * @template T, R
 * @param {T[]} items
 * @param {number} limit
 * @param {(item: T) => Promise<R>} run
 * @returns {Promise<R[]>}
 */
async function mapLimit(items, limit, run) {
  /** @type {R[]} */
  const results = new Array(items.length);
  let next = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && next < items.length) {
      const index = next;
      next += 1;
      try {
        results[index] = await run(items[index]);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

/**
 * 유머 하나를 목록에서 빼고 전체 · 주제 건수를 맞춘다
 * @param {HumorListResponse} list
 * @param {HumorListItem} humor
 * @returns {HumorListResponse}
 */
function removeHumor(list, humor) {
  const humors = list.humors.filter(({ id }) => id !== humor.id);
  return {
    ...list,
    total: humors.length,
    topics: list.topics.map((row) =>
      humor.topics.includes(row.topic) ? { ...row, count: Math.max(0, row.count - 1) } : row
    ),
    humors,
  };
}

/**
 * 유머 한 건의 상세를 받는다. 404 면 null
 * @param {Api} api
 * @param {HumorLang} lang
 * @param {number} id
 * @returns {Promise<HumorDetail | null>}
 */
async function fetchDetail(api, lang, id) {
  const url = `${API_PATH}/${id}?lang=${lang}`;
  const { status, data } = await request(api, url, { allow404: true });
  if (status === 404) return null;
  const detail = /** @type {HumorDetail} */ (data);
  if (detail?.id !== id) throw new Error(`상세 응답이 요청한 유머가 아닙니다: ${url}`);
  return detail;
}

/**
 * @param {Api} api
 * @param {HumorLang} lang
 * @returns {Promise<{ list: HumorListResponse, details: HumorDetail[], dropped: number[] }>}
 */
async function collectLang(api, lang) {
  const listUrl = `${API_PATH}?lang=${lang}`;
  const reply = await request(api, listUrl);
  const received = /** @type {HumorListResponse} */ (reply.data);
  if (!Array.isArray(received?.humors)) throw new Error(`목록 응답에 humors 배열이 없습니다: ${listUrl}`);
  const replies = await mapLimit(received.humors, DETAIL_CONCURRENCY, ({ id }) => fetchDetail(api, lang, id));
  let list = received;
  /** @type {HumorDetail[]} */
  const details = [];
  /** @type {number[]} */
  const dropped = [];
  received.humors.forEach((humor, index) => {
    const detail = replies[index];
    if (detail) {
      details.push(detail);
      return;
    }
    list = removeHumor(list, humor);
    dropped.push(humor.id);
  });
  if (dropped.length > MAX_DROPPED_PER_LANG) {
    throw new Error(
      `${lang} 유머 ${dropped.length}건의 상세가 404 입니다(${dropped.join(', ')}). 상세 API 가 한꺼번에 404 를 준다 — 배포하지 않는다`
    );
  }
  if (list.humors.length === 0) throw new Error(`유머 목록이 비었습니다: ${lang}`);
  return { list, details, dropped };
}

/**
 * @param {Api} api
 * @returns {Promise<SitemapRow[]>}
 */
async function collectSitemap(api) {
  const { data } = await request(api, `${API_PATH}/sitemap`);
  if (!Array.isArray(data)) throw new Error(`sitemap 응답이 배열이 아닙니다: ${API_PATH}/sitemap`);
  return data
    .filter((row) => Number.isInteger(row?.id) && row.id > 0)
    .map(({ id, update_date }) => ({ id, update_date }));
}

/**
 * 두 언어의 목록 · 한 건과 sitemap 을 받는다. 상세만 몇 건씩 함께 받고 나머지는 차례로 받는다. 하나라도 끝내 못 받으면 던진다
 * @param {Api} api
 * @returns {Promise<HumorData>}
 */
async function collectHumorData(api) {
  const ko = await collectLang(api, 'ko');
  const en = await collectLang(api, 'en');
  const sitemap = await collectSitemap(api);
  return {
    lists: { ko: ko.list, en: en.list },
    details: { ko: ko.details, en: en.details },
    sitemap,
    dropped: { ko: ko.dropped, en: en.dropped },
  };
}

/**
 * 뺀 유머를 알리는 한 줄. 뺀 것이 없으면 null
 * @param {Dropped} dropped
 * @returns {string | null}
 */
function droppedLine(dropped) {
  const parts = LANGS.filter((lang) => dropped[lang].length > 0).map(
    (lang) => `${lang} ${dropped[lang].join(', ')}`
  );
  return parts.length > 0 ? `뺀 유머(상세 404): ${parts.join(' · ')}` : null;
}

/**
 * @param {string} file
 * @param {unknown} value
 * @returns {void}
 */
function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value));
}

/**
 * public/data/humor 를 비우고 새로 적는다. 내려간 유머의 예전 파일이 남지 않게 한다
 * @param {HumorData} data
 * @param {string} rootDir
 * @returns {void}
 */
function writeHumorData(data, rootDir) {
  const humorDir = path.join(rootDir, 'public/data/humor');
  fs.rmSync(humorDir, { recursive: true, force: true });
  for (const lang of LANGS) {
    writeJson(path.join(humorDir, lang, 'list.json'), data.lists[lang]);
    for (const detail of data.details[lang]) {
      writeJson(path.join(humorDir, lang, `${detail.id}.json`), detail);
    }
  }
  writeJson(path.join(rootDir, 'build-data/humor-sitemap.json'), data.sitemap);
}

module.exports = { collectHumorData, droppedLine, writeHumorData };
