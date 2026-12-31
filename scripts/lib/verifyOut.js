// 빌드 산출물(out/)의 광고 · 분석 · 검색 태그와 파일이 어긋났는지 본다. 실행은 scripts/verify-out.js

/**
 * @typedef {import('../../model/humor').HumorLang} HumorLang
 * @typedef {{ siteUrl: string, adsenseClient: string, gtmId: string, gaId: string, googleSiteVerification: string }} SiteConfig
 * @typedef {{
 *   kind: 'entry' | 'notFound' | 'home' | 'topic' | 'item' | 'full' | 'ignored' | 'unknown',
 *   lang?: HumorLang,
 *   id?: number,
 *   slug?: string,
 * }} HtmlClass
 * @typedef {{
 *   files: string[],
 *   read: (relPath: string) => string,
 *   lists: { ko: number[], en: number[] },
 * }} SiteOutput
 */

/** @type {HumorLang[]} */
const LANGS = ['ko', 'en'];

const GOOGLE_VERIFICATION_FILE = 'googlee4e66f52d37b17c7.html';
// ads.txt 에 적는 구글의 인증 기관 ID. 모든 애드센스 게시자가 같다
const GOOGLE_CERTIFICATION_ID = 'f08c47fec0942fa0';
const ENTRY_FILES = ['index.html', 'humor/index.html'];
const NOT_FOUND_FILES = ['404.html', '404/index.html'];
const HOME_HTML = /^humor\/(ko|en)\/index\.html$/;
const TOPIC_HTML = /^humor\/(ko|en)\/topics\/([^/]+)\/index\.html$/;
const ITEM_HTML = /^humor\/(ko|en)\/(\d+)\/(full\/)?index\.html$/;

/**
 * @param {string} relPath out/ 기준 경로
 * @returns {HtmlClass}
 */
function classifyHtml(relPath) {
  if (relPath === GOOGLE_VERIFICATION_FILE) return { kind: 'ignored' };
  if (ENTRY_FILES.includes(relPath)) return { kind: 'entry' };
  if (NOT_FOUND_FILES.includes(relPath)) return { kind: 'notFound' };

  const home = HOME_HTML.exec(relPath);
  if (home) return { kind: 'home', lang: /** @type {HumorLang} */ (home[1]) };
  const topic = TOPIC_HTML.exec(relPath);
  if (topic) return { kind: 'topic', lang: /** @type {HumorLang} */ (topic[1]), slug: topic[2] };
  const item = ITEM_HTML.exec(relPath);
  if (item) {
    return { kind: item[3] ? 'full' : 'item', lang: /** @type {HumorLang} */ (item[1]), id: Number(item[2]) };
  }
  return { kind: 'unknown' };
}

const SCRIPT = /(<script\b(?:[^>"']|"[^"]*"|'[^']*')*>)([\s\S]*?)<\/script>/gi;
const SCRIPT_OR_COMMENT = new RegExp(`${SCRIPT.source}|<!--[\\s\\S]*?(?:-->|$)`, 'gi');
// type 이 없거나 이 가운데 하나여야 브라우저가 실행한다. application/json(화면 데이터) 등은 실행되지 않는다
const RUNNABLE_TYPES = ['', 'module', 'text/javascript', 'application/javascript'];

/**
 * HTML 주석을 뺀다. 스크립트 안의 글은 그대로 둔다
 * @param {string} html
 * @returns {string}
 */
const withoutComments = (html) => html.replace(SCRIPT_OR_COMMENT, (match) => (match.startsWith('<!--') ? '' : match));

/**
 * 여는 태그마다 속성을 읽는다. 속성의 순서와 다른 속성(data-next-head 등)에 매이지 않는다
 * @param {string} html
 * @param {string} name
 * @returns {Record<string, string>[]}
 */
function tagsOf(html, name) {
  const tags = html.match(new RegExp(`<${name}\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, 'gi')) ?? [];
  return tags.map((tag) =>
    Object.fromEntries([...tag.matchAll(/([^\s"'=<>/]+)="([^"]*)"/g)].map(([, key, value]) => [key.toLowerCase(), value]))
  );
}

/**
 * 브라우저가 실행하는 스크립트. src 가 있으면 본문은 실행되지 않으므로 비운다
 * @param {string} html
 * @returns {{ src: string, code: string }[]}
 */
const runnableScripts = (html) =>
  [...html.matchAll(SCRIPT)].flatMap(([, openTag, code]) => {
    const { type = '', src = '' } = tagsOf(openTag, 'script')[0];
    return RUNNABLE_TYPES.includes(type.toLowerCase()) ? [{ src, code: src ? '' : code }] : [];
  });

/**
 * 태그 이름의 첫 요소 안에 든 글자. 안쪽 태그와 주석은 뺀다
 * @param {string} html
 * @param {string} name
 * @returns {string}
 */
function textOf(html, name) {
  const match = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'i').exec(html);
  return match ? match[1].replace(/<[^>]*>/g, '').trim() : '';
}

/**
 * @param {HtmlClass} page
 * @param {string} siteUrl
 * @returns {string} 그 화면의 canonical 이어야 하는 주소
 */
function canonicalUrl({ kind, lang, id, slug }, siteUrl) {
  // 들머리(/ · /humor/)는 영어 첫 화면의 별칭이다
  if (kind === 'entry') return `${siteUrl}/humor/en/`;
  if (kind === 'home') return `${siteUrl}/humor/${lang}/`;
  if (kind === 'topic') return `${siteUrl}/humor/${lang}/topics/${slug}/`;
  return `${siteUrl}/humor/${lang}/${id}/`;
}

/**
 * @param {string} relPath out/ 기준 경로
 * @param {string} source
 * @param {SiteConfig} config
 * @returns {string[]} 어긋난 것마다 한 줄
 */
function checkHtml(relPath, source, config) {
  const page = classifyHtml(relPath);
  if (page.kind === 'ignored') return [];
  if (page.kind === 'unknown') return [`${relPath}: 모르는 HTML`];

  const { siteUrl, adsenseClient, gtmId, gaId, googleSiteVerification } = config;
  const live = withoutComments(source);
  const scripts = runnableScripts(live);
  // 태그는 스크립트 안의 글을 비운 HTML 에서 찾는다
  const html = live.replace(SCRIPT, '$1</script>');
  const [head] = html.split('</head>');
  const metas = tagsOf(head, 'meta');
  /** @type {string[]} */
  const problems = [];
  /**
   * @param {boolean} ok
   * @param {string} problem
   */
  const expect = (ok, problem) => {
    if (!ok) problems.push(`${relPath}: ${problem}`);
  };
  /**
   * @param {string} name
   * @param {string} content
   */
  const hasMeta = (name, content) => metas.some((meta) => meta.name === name && meta.content === content);
  const expectCanonical = () => {
    const expected = canonicalUrl(page, siteUrl);
    const found = tagsOf(head, 'link').filter(({ rel }) => rel === 'canonical').map(({ href }) => href);
    expect(
      found.length === 1 && found[0] === expected,
      `canonical 이 ${expected} 하나여야 하는데 ${found.join(', ') || '없음'}`
    );
  };

  expect(hasMeta('google-adsense-account', adsenseClient), 'google-adsense-account 메타가 없거나 값이 다름');
  expect(hasMeta('google-site-verification', googleSiteVerification), 'google-site-verification 메타가 없거나 값이 다름');

  /**
   * @param {number} count
   * @param {string} name
   */
  const expectOne = (count, name) => expect(count === 1, `${name} 가 1개여야 하는데 ${count}개`);
  /** @param {string} url */
  const scriptCount = (url) => scripts.filter(({ src }) => src === url).length;
  const gtmLoaders = scripts.filter(
    ({ code }) => code.includes('googletagmanager.com/gtm.js') && code.includes(`'${gtmId}'`)
  );
  const gtmFrames = tagsOf(html, 'iframe').filter(
    ({ src }) => src === `https://www.googletagmanager.com/ns.html?id=${gtmId}`
  );
  expectOne(gtmLoaders.length, `GTM 스크립트(gtm.js, ${gtmId})`);
  expectOne(gtmFrames.length, `GTM noscript(ns.html, ${gtmId})`);
  const gtagCount = scriptCount(`https://www.googletagmanager.com/gtag/js?id=${gaId}`);
  const gaConfigCount = scripts.filter(({ code }) => code.includes(`gtag('config', '${gaId}'`)).length;
  expect(
    gtagCount === 1 && gaConfigCount === 1,
    `GA 스크립트(${gaId})가 1개씩이어야 하는데 gtag/js ${gtagCount}개, GA 설정 ${gaConfigCount}개`
  );

  // 광고 스크립트는 client 와 상관없이 모두 세고, 이 사이트 것도 따로 센다
  const adScripts = scripts.filter(({ src, code }) => `${src}${code}`.includes('adsbygoogle.js'));
  const adCount = scriptCount(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`);
  const adExpected = page.kind === 'entry' || page.kind === 'notFound' ? 0 : 1;
  expect(
    adCount === adExpected && adScripts.length === adExpected,
    `광고 스크립트가 ${adExpected}개여야 하는데 ${adScripts.length}개(이 사이트 것 ${adCount}개)`
  );

  if (page.kind === 'notFound') {
    expect(hasMeta('robots', 'noindex'), 'robots noindex 메타가 없음');
    return problems;
  }
  const noindex = tagsOf(html, 'meta').some(({ name, content }) => name === 'robots' && /noindex/i.test(content ?? ''));
  expect(!noindex, 'robots 메타에 noindex 가 있음');
  // 즉시 넘기는 meta refresh 를 검색 엔진은 영구 리다이렉트로 읽는다. noscript 안의 것도 센다
  const refresh = tagsOf(html, 'meta').some((meta) => /^refresh$/i.test(meta['http-equiv'] ?? ''));
  expect(!refresh, 'meta refresh 가 있음');
  expectCanonical();
  if (page.kind === 'entry') {
    expect(live.includes('location.replace'), 'location.replace 가 없음');
    return problems;
  }
  expect(tagsOf(html, 'html')[0]?.lang === page.lang, `<html lang> 이 ${page.lang} 가 아님`);
  expect(textOf(head, 'title') !== '', '<title> 이 없거나 비었음');
  if (page.kind === 'item' || page.kind === 'full') {
    expect(textOf(html, 'h1') !== '', '글자가 든 <h1> 이 없음');
    expect(metas.some((meta) => meta.property === 'og:image' && Boolean(meta.content)), 'og:image 메타가 없거나 비었음');
  }
  return problems;
}

/**
 * ads.txt · robots.txt 의 줄. # 뒤의 주석과 앞뒤 공백을 뺀다
 * @param {string} text
 * @returns {string[]}
 */
const liveLines = (text) => text.split('\n').map((line) => line.replace(/#.*/, '').trim());

/**
 * @param {SiteOutput} output
 * @param {SiteConfig} config
 * @returns {string[]} 어긋난 것마다 한 줄
 */
function checkSite({ files, read, lists }, { siteUrl, adsenseClient }) {
  const made = new Set(files);
  /** @type {string[]} */
  const problems = [];
  /**
   * @param {string} file
   * @param {string} [reason]
   * @returns {boolean} 파일이 있는가
   */
  const expectFile = (file, reason) => {
    if (made.has(file)) return true;
    problems.push(`${file}: 파일이 없음${reason ? `(${reason})` : ''}`);
    return false;
  };

  const publisherLine = `google.com, ${adsenseClient.replace(/^ca-/, '')}, DIRECT, ${GOOGLE_CERTIFICATION_ID}`;
  if (expectFile('ads.txt') && !liveLines(read('ads.txt')).includes(publisherLine)) {
    problems.push(`ads.txt: "${publisherLine}" 줄이 없음`);
  }
  expectFile(GOOGLE_VERIFICATION_FILE);
  expectFile('.nojekyll');
  for (const file of [...ENTRY_FILES, '404.html']) expectFile(file);
  const sitemapLine = `Sitemap: ${siteUrl}/sitemap.xml`;
  if (expectFile('robots.txt')) {
    const lines = liveLines(read('robots.txt'));
    if (!lines.includes(sitemapLine)) problems.push(`robots.txt: "${sitemapLine}" 줄이 없음`);
    if (lines.some((line) => /^disallow:\s*\/$/i.test(line))) problems.push('robots.txt: 사이트 전체를 막는 "Disallow: /" 가 있음');
  }

  if (expectFile('sitemap.xml')) {
    const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, loc]) => loc);
    for (const loc of locs) {
      if (loc.startsWith(`${siteUrl}/`)) expectFile(`${loc.slice(siteUrl.length + 1)}index.html`, 'sitemap.xml 의 주소');
      else problems.push(`sitemap.xml: 이 사이트의 주소가 아님 ${loc}`);
    }
    const needed = LANGS.filter((lang) => lists[lang].length > 0).flatMap((lang) => [
      `${siteUrl}/humor/${lang}/`,
      ...lists[lang].map((id) => `${siteUrl}/humor/${lang}/${id}/`),
    ]);
    if (locs.length === 0) problems.push('sitemap.xml: <loc> 이 하나도 없음');
    else problems.push(...needed.filter((url) => !locs.includes(url)).map((url) => `sitemap.xml: ${url} 가 없음`));
  }

  for (const lang of LANGS) {
    if (lists[lang].length > 0) expectFile(`humor/${lang}/index.html`, '언어별 첫 화면');
    for (const id of lists[lang]) {
      expectFile(`humor/${lang}/${id}/index.html`, '목록의 유머');
      expectFile(`humor/${lang}/${id}/full/index.html`, '목록의 유머');
      expectFile(`data/humor/${lang}/${id}.json`, '목록의 유머');
    }
  }
  return problems;
}

module.exports = { classifyHtml, checkHtml, checkSite };
