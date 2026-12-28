// 빌드 전에 유머 데이터를 받는다: npm run data
const path = require('path');

const { apiBase } = require('../site.config.json');
const { collectHumorData, droppedLine, writeHumorData } = require('./lib/humorData');

const TIMEOUT_MS = 10000;

/**
 * @param {string} url
 * @returns {Promise<{ status: number, data?: unknown }>}
 */
async function fetchJson(url) {
  const response = await fetch(`${apiBase}${url}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status !== 200) return { status: response.status };
  return { status: 200, data: await response.json() };
}

/**
 * @param {number} ms
 * @returns {Promise<void>}
 */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const data = await collectHumorData({ fetchJson, wait });
  writeHumorData(data, path.join(__dirname, '..'));
  console.log(`유머 데이터: ko ${data.lists.ko.humors.length}건 · en ${data.lists.en.humors.length}건`);
  const dropped = droppedLine(data.dropped);
  if (dropped) console.log(dropped);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
