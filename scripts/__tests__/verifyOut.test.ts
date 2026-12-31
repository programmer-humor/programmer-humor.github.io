import site from 'site.config.json';

import { checkHtml, checkSite, classifyHtml } from 'scripts/lib/verifyOut';

const S = site.siteUrl;
const AD = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${site.adsenseClient}" crossorigin="anonymous"></script>`;
const TAGS =
  `<meta name="google-adsense-account" content="${site.adsenseClient}"/>` +
  `<meta name="google-site-verification" content="${site.googleSiteVerification}"/>` +
  `<script>j.src='https://www.googletagmanager.com/gtm.js?id='+i;('${site.gtmId}')</script>` +
  `<script async src="https://www.googletagmanager.com/gtag/js?id=${site.gaId}"></script>` +
  `<script>
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());

        gtag('config', '${site.gaId}');
    </script>`;
const NOSCRIPT = `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${site.gtmId}"></iframe></noscript>`;
const html = (lang: string, head: string, body = '') =>
  `<!DOCTYPE html><html lang="${lang}"><head>${TAGS}${head}</head><body>${NOSCRIPT}${body}</body></html>`;
const canonical = (path: string) => `<link rel="canonical" href="${S}${path}"/>`;
const OG = '<meta property="og:image" content="https://img.example/143.jpg"/>';
const TITLE = '<title>금요일 배포 — Programmer Humor</title>';
const item = (head = AD + TITLE + canonical('/humor/ko/143/') + OG, body = '<h1>금요일 배포</h1>') =>
  html('ko', head, body);
const ITEM = 'humor/ko/143/index.html';

describe('산출물 점검', () => {
  it('파일 경로로 화면 종류를 안다', () => {
    expect(classifyHtml('index.html')).toEqual({ kind: 'entry' });
    expect(classifyHtml('humor/index.html')).toEqual({ kind: 'entry' });
    expect(classifyHtml('404.html')).toEqual({ kind: 'notFound' });
    expect(classifyHtml('404/index.html')).toEqual({ kind: 'notFound' });
    expect(classifyHtml('humor/en/index.html')).toEqual({ kind: 'home', lang: 'en' });
    expect(classifyHtml('humor/ko/topics/git/index.html')).toEqual({ kind: 'topic', lang: 'ko', slug: 'git' });
    expect(classifyHtml(ITEM)).toEqual({ kind: 'item', lang: 'ko', id: 143 });
    expect(classifyHtml('humor/ko/143/full/index.html')).toEqual({ kind: 'full', lang: 'ko', id: 143 });
    expect(classifyHtml('googlee4e66f52d37b17c7.html')).toEqual({ kind: 'ignored' });
    expect(classifyHtml('humor/fr/index.html')).toEqual({ kind: 'unknown' });
  });

  it('제대로 된 화면은 어긋난 것이 없다', () => {
    expect(checkHtml(ITEM, item(), site)).toEqual([]);
    expect(checkHtml('humor/ko/143/full/index.html', item(), site)).toEqual([]);
    expect(checkHtml('humor/en/index.html', html('en', AD + TITLE + canonical('/humor/en/')), site)).toEqual([]);
    expect(checkHtml('index.html', html('ko', `<script>location.replace('/humor/ko/')</script>${canonical('/humor/en/')}`), site)).toEqual([]);
    expect(checkHtml('404.html', html('ko', '<meta name="robots" content="noindex"/>'), site)).toEqual([]);
  });

  it('유머 화면은 광고 스크립트가 정확히 한 번', () => {
    const noAd = checkHtml(ITEM, item(TITLE + canonical('/humor/ko/143/') + OG), site);
    expect(noAd).toHaveLength(1);
    expect(noAd[0]).toContain(ITEM);
    expect(checkHtml(ITEM, item(AD + AD + TITLE + canonical('/humor/ko/143/') + OG), site)).toHaveLength(1);
  });

  it('들머리 · 404 에 광고 스크립트가 있으면 어긋남', () => {
    expect(checkHtml('index.html', html('ko', `${AD}<script>location.replace('/humor/ko/')</script>${canonical('/humor/en/')}`), site)).toHaveLength(1);
    expect(checkHtml('404.html', html('ko', `${AD}<meta name="robots" content="noindex"/>`), site)).toHaveLength(1);
  });

  it('애드센스 메타 · GTM · GA · 사이트 인증은 모든 화면에', () => {
    const bare = `<!DOCTYPE html><html lang="ko"><head>${AD}${TITLE}${canonical('/humor/ko/143/')}${OG}</head><body><h1>금요일 배포</h1></body></html>`;
    expect(checkHtml(ITEM, bare, site)).toHaveLength(5);
  });

  it('canonical 은 자기 주소, 크게 보기는 유머 주소', () => {
    expect(checkHtml(ITEM, item(AD + TITLE + canonical('/humor/ko/144/') + OG), site)).toHaveLength(1);
    expect(checkHtml('humor/ko/143/full/index.html', item(AD + TITLE + canonical('/humor/ko/143/full/') + OG), site)).toHaveLength(1);
  });

  it('유머에 이미지나 제목이 없으면 어느 파일의 무엇인지 알린다', () => {
    const noImage = checkHtml(ITEM, item(AD + TITLE + canonical('/humor/ko/143/')), site);
    expect(noImage).toEqual([expect.stringMatching(/^humor\/ko\/143\/index\.html: .*og:image/)]);
    const noTitle = checkHtml(ITEM, item(undefined, '<h1></h1>'), site);
    expect(noTitle).toEqual([expect.stringMatching(/^humor\/ko\/143\/index\.html: .*h1/)]);
  });

  it('영어 화면의 <html lang> 은 en', () => {
    expect(checkHtml('humor/en/index.html', html('ko', AD + TITLE + canonical('/humor/en/')), site)).toHaveLength(1);
  });

  it('모르는 HTML 은 알린다', () => {
    expect(checkHtml('old/page.html', '<html></html>', site)).toEqual([expect.stringContaining('old/page.html')]);
  });

  it('사이트 단위: 광고 · 인증 파일, sitemap 의 주소마다 파일, 목록의 유머마다 페이지와 데이터', () => {
    const files = [
      'ads.txt', 'googlee4e66f52d37b17c7.html', 'sitemap.xml', 'robots.txt', '.nojekyll',
      'index.html', 'humor/index.html', '404.html',
      'humor/ko/index.html', 'humor/ko/143/index.html', 'humor/ko/143/full/index.html', 'data/humor/ko/143.json',
    ];
    const texts: Record<string, string> = {
      'ads.txt': 'google.com, pub-4820790011788742, DIRECT, f08c47fec0942fa0',
      'robots.txt': `User-agent: *\nAllow: /\n\nSitemap: ${S}/sitemap.xml\n`,
      'sitemap.xml': `<urlset><url><loc>${S}/humor/ko/</loc></url><url><loc>${S}/humor/ko/143/</loc></url></urlset>`,
    };
    const out = (list: string[]) => ({ files: list, read: (p: string) => texts[p] ?? '', lists: { ko: [143], en: [] } });
    expect(checkSite(out(files), site)).toEqual([]);
    expect(checkSite(out(files.filter((f) => f !== 'ads.txt')), site)).toEqual([expect.stringContaining('ads.txt')]);
    expect(checkSite(out(files.filter((f) => f !== 'humor/ko/143/index.html')), site)).toHaveLength(2);
    expect(checkSite(out(files.filter((f) => f !== 'data/humor/ko/143.json')), site)).toEqual([expect.stringContaining('data/humor/ko/143.json')]);
  });
});

describe('산출물 점검: 조용히 빠지기 쉬운 것', () => {
  const NOINDEX = '<meta name="robots" content="noindex"/>';
  const REDIRECT = `<script>location.replace('/humor/ko/')</script>`;
  const OTHER_AD = AD.replace(site.adsenseClient, 'ca-pub-0000000000000000');
  const pages: [string, string, string][] = [
    ['humor/ko/index.html', '/humor/ko/', AD + TITLE],
    ['humor/ko/topics/git/index.html', '/humor/ko/topics/git/', AD + TITLE],
    [ITEM, '/humor/ko/143/', AD + TITLE + OG],
    ['humor/ko/143/full/index.html', '/humor/ko/143/', AD + TITLE + OG],
    ['index.html', '/humor/en/', REDIRECT],
    ['humor/index.html', '/humor/en/', REDIRECT],
  ];
  const page = (path: string, head: string) => html('ko', head + canonical(path), '<h1>금요일 배포</h1>');

  it.each(pages)('%s 에 noindex 가 있으면 어긋남', (file, path, head) => {
    expect(checkHtml(file, page(path, head), site)).toEqual([]);
    expect(checkHtml(file, page(path, `${head}<meta name="robots" content="index, follow"/>`), site)).toEqual([]);
    for (const robots of [NOINDEX, '<meta content="NOINDEX, nofollow" name="robots"/>']) {
      expect(checkHtml(file, page(path, head + robots), site)).toEqual([
        expect.stringMatching(new RegExp(`^${file}: .*noindex`)),
      ]);
    }
  });

  // 즉시 넘기는 meta refresh 를 검색 엔진은 영구 리다이렉트로 읽는다. 들머리가 한국어로 넘기면 canonical(영어 첫 화면)과 어긋난다
  it.each(pages)('%s 에 meta refresh 가 있으면 어긋남(noscript 안이어도)', (file, path, head) => {
    for (const refresh of [
      '<meta http-equiv="refresh" content="0;url=/humor/ko/"/>',
      '<noscript><meta content="0;url=/humor/ko/" http-equiv="Refresh"/></noscript>',
    ]) {
      expect(checkHtml(file, page(path, head + refresh), site)).toEqual([
        expect.stringMatching(new RegExp(`^${file}: .*meta refresh`)),
      ]);
    }
  });

  it.each(['index.html', 'humor/index.html'])('들머리 %s 의 canonical 은 영어 첫 화면', (file) => {
    for (const path of ['/', '/humor/', '/humor/ko/']) {
      expect(checkHtml(file, page(path, REDIRECT), site)).toEqual([
        expect.stringMatching(new RegExp(`^${file}: canonical`)),
      ]);
    }
  });

  it('들머리 · 404 는 client 가 달라도 광고 스크립트가 있으면 어긋남', () => {
    expect(checkHtml('index.html', page('/humor/en/', REDIRECT + OTHER_AD), site)).toEqual([expect.stringMatching(/^index\.html: 광고/)]);
    expect(checkHtml('404.html', html('ko', NOINDEX + OTHER_AD), site)).toEqual([expect.stringMatching(/^404\.html: 광고/)]);
  });

  it('유머 화면은 다른 client 의 광고 스크립트가 더 있거나 대신 있으면 어긋남', () => {
    const [file, path] = pages[0];
    expect(checkHtml(file, page(path, AD + OTHER_AD + TITLE), site)).toEqual([expect.stringMatching(/: 광고/)]);
    expect(checkHtml(file, page(path, OTHER_AD + TITLE), site)).toEqual([expect.stringMatching(/: 광고/)]);
  });

  it('화면 데이터(JSON)의 글에 adsbygoogle.js 가 나와도 광고 스크립트로 세지 않는다', () => {
    const data = '<script id="__NEXT_DATA__" type="application/json">{"title":"adsbygoogle.js"}</script>';
    const [file, path, head] = pages[0];
    expect(checkHtml(file, page(path, head + data), site)).toEqual([]);
  });

  const siteProblems = (locs: string[], without: string[] = [], lists = { ko: [143], en: [7] }) => {
    const files = [
      'ads.txt', 'googlee4e66f52d37b17c7.html', 'sitemap.xml', 'robots.txt', '.nojekyll',
      'index.html', 'humor/index.html', '404.html', 'humor/ko/index.html', 'humor/en/index.html',
      'humor/ko/143/index.html', 'humor/ko/143/full/index.html', 'data/humor/ko/143.json',
      'humor/en/7/index.html', 'humor/en/7/full/index.html', 'data/humor/en/7.json',
    ].filter((file) => !without.includes(file));
    const texts: Record<string, string> = {
      'ads.txt': 'google.com, pub-4820790011788742, DIRECT, f08c47fec0942fa0',
      'robots.txt': `Sitemap: ${S}/sitemap.xml`,
      'sitemap.xml': `<urlset>${locs.map((path) => `<url><loc>${S}${path}</loc></url>`).join('')}</urlset>`,
    };
    return checkSite({ files, read: (path) => texts[path] ?? '', lists }, site);
  };
  const LOCS = ['/humor/ko/', '/humor/en/', '/humor/ko/143/', '/humor/en/7/'];

  it('sitemap 이 비었으면 한 줄로 알린다', () => {
    expect(siteProblems(LOCS)).toEqual([]);
    expect(siteProblems([])).toEqual([expect.stringMatching(/^sitemap\.xml: /)]);
  });

  it.each(LOCS)('sitemap 에 %s 가 빠졌으면 어긋남', (missing) => {
    expect(siteProblems(LOCS.filter((path) => path !== missing))).toEqual([`sitemap.xml: ${S}${missing} 가 없음`]);
  });

  it.each(['index.html', 'humor/index.html', '404.html'])('%s 파일이 없으면 한 줄로 알린다', (file) => {
    expect(siteProblems(LOCS, [file])).toEqual([`${file}: 파일이 없음`]);
  });

  it('언어별 첫 화면 파일은 그 언어의 목록이 비어 있지 않을 때만 있어야 한다', () => {
    const koOnly = LOCS.filter((path) => path.startsWith('/humor/ko/'));
    expect(siteProblems(koOnly, ['humor/en/index.html'], { ko: [143], en: [] })).toEqual([]);
    // 주소도 sitemap 에 있으면 그 파일을 두 규칙이 각각 알린다
    const missing = siteProblems(LOCS, ['humor/en/index.html']);
    expect(missing).toContain('humor/en/index.html: 파일이 없음(언어별 첫 화면)');
    expect(missing).toHaveLength(2);
  });
});

describe('산출물 점검: 동작하지 않거나 두 번 실린 태그', () => {
  const good = item();
  const GTM = /<script>j\.src=.*?<\/script>/.exec(TAGS)?.[0] ?? '';
  const GTAG = /<script async src="[^"]*gtag\/js[^"]*"><\/script>/.exec(TAGS)?.[0] ?? '';
  const ADSENSE_META = /<meta name="google-adsense-account"[^>]*>/.exec(TAGS)?.[0] ?? '';
  const CANONICAL = canonical('/humor/ko/143/');
  const GA_CONFIG = /<script>\s*window\.dataLayer[\s\S]*?<\/script>/.exec(TAGS)?.[0] ?? '';
  const swap = (from: string, to: string) => {
    expect(from).not.toBe('');
    expect(good.split(from)).toHaveLength(2);
    return checkHtml(ITEM, good.replace(from, () => to), site);
  };
  const one = (word: string) => [expect.stringMatching(new RegExp(`^humor/ko/143/index\\.html: .*${word}`))];

  const tags: [string, string, string][] = [
    ['광고', AD, '광고 스크립트'],
    ['gtag', GTAG, 'gtag/js'],
    ['GTM 스크립트', GTM, 'gtm\\.js'],
    ['GTM noscript', NOSCRIPT, 'ns\\.html'],
    ['애드센스 메타', ADSENSE_META, 'google-adsense-account'],
    ['canonical', CANONICAL, 'canonical'],
  ];
  it.each(tags)('주석으로 감싼 %s 은(는) 없는 것이다', (_, tag, word) => {
    expect(swap(tag, `<!-- ${tag} -->`)).toEqual(one(word));
  });

  it('닫히지 않은 주석은 문서 끝까지 주석이다', () => {
    expect(swap(NOSCRIPT, `<!-- ${NOSCRIPT}`)).toEqual(expect.arrayContaining(one('ns\\.html')));
  });

  it('주석을 빼도 noscript 와 스크립트 안의 글은 남는다', () => {
    expect(swap(GTM, GTM.replace('<script>', '<script>/* <!-- */'))).toEqual([]);
    expect(swap('<h1>금요일 배포</h1>', '<h1>금요일<!-- --> 배포</h1><!-- 끝 -->')).toEqual([]);
  });

  it('preload · 본문 글 · 실행되지 않는 스크립트는 gtag 가 아니다', () => {
    const url = `https://www.googletagmanager.com/gtag/js?id=${site.gaId}`;
    const asString = `<script>var s='<script src="${url}">';</script>`;
    for (const fake of [`<link rel="preload" as="script" href="${url}"/>`, `<p>${url}</p>`, asString, GTAG.replace('async', 'type="text/plain"')]) {
      expect(swap(GTAG, fake)).toEqual(one('gtag/js'));
    }
  });

  it.each([
    ['광고 client', AD, site.adsenseClient, '광고 스크립트'],
    ['GA ID', GTAG, site.gaId, 'gtag/js'],
    ['GTM ID', GTM, site.gtmId, 'gtm\\.js'],
    ['noscript 의 GTM ID', NOSCRIPT, site.gtmId, 'ns\\.html'],
  ])('%s 의 끝에 글자가 더 붙으면 다른 값이다', (_, tag, id, word) => {
    expect(swap(tag, tag.replace(id, `${id}9`))).toEqual(one(word));
  });

  it.each([
    ['GTM 스크립트', GTM, 'gtm\\.js'],
    ['GTM noscript', NOSCRIPT, 'ns\\.html'],
    ['gtag', GTAG, 'gtag/js'],
  ])('%s 이(가) 두 번 실리면 어긋남', (_, tag, word) => {
    expect(swap(tag, tag + tag)).toEqual(one(word));
  });

  it('GA 설정은 정확히 한 번, 이 사이트의 ID 로', () => {
    for (const wrong of ['', `<!-- ${GA_CONFIG} -->`, GA_CONFIG + GA_CONFIG, GA_CONFIG.replace(site.gaId, `${site.gaId}9`)]) {
      expect(swap(GA_CONFIG, wrong)).toEqual(one('GA 설정'));
    }
  });

  it('유머의 글에 광고 주소가 나와도 광고로 세지 않는다', () => {
    const url = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${site.adsenseClient}`;
    const data = `<script id="__NEXT_DATA__" type="application/json">{"content":"${url}"}</script>`;
    expect(swap('<h1>금요일 배포</h1>', `<h1>금요일 배포</h1><p>${url}</p>${data}`)).toEqual([]);
  });

  const PUBLISHER = 'google.com, pub-4820790011788742, DIRECT, f08c47fec0942fa0';
  const ROBOTS = `User-agent: *\nAllow: /\n\nSitemap: ${S}/sitemap.xml\n`;
  const textFiles = (ads: string, robots: string) => {
    const texts: Record<string, string> = {
      'ads.txt': ads,
      'robots.txt': robots,
      'sitemap.xml': `<urlset><url><loc>${S}/humor/ko/</loc></url></urlset>`,
    };
    const files = [
      ...Object.keys(texts), 'googlee4e66f52d37b17c7.html', '.nojekyll',
      'index.html', 'humor/index.html', '404.html', 'humor/ko/index.html',
    ];
    return checkSite({ files, read: (path) => texts[path] ?? '', lists: { ko: [], en: [] } }, site);
  };

  it('ads.txt 의 게시자 줄은 주석이 아니고 글자 그대로여야 한다', () => {
    expect(textFiles(`# 광고\n  ${PUBLISHER}  \r\n`, ROBOTS)).toEqual([]);
    for (const ads of [`# ${PUBLISHER}`, PUBLISHER.replace('8742', '87429'), PUBLISHER.replace('DIRECT', 'RESELLER'), 'pub-4820790011788742', '']) {
      expect(textFiles(ads, ROBOTS)).toEqual([expect.stringMatching(/^ads\.txt: /)]);
    }
  });

  it('robots.txt 는 Sitemap 줄이 살아 있고 전체를 막지 않아야 한다', () => {
    expect(textFiles(PUBLISHER, `${ROBOTS}# Disallow: /\nDisallow: /tmp/\nDisallow:\n`)).toEqual([]);
    for (const robots of [ROBOTS.replace('Sitemap', '# Sitemap'), ROBOTS.replace('.xml', '.xml.gz'), `${ROBOTS}Disallow: /\n`, `${ROBOTS}disallow:/ # 막음\n`]) {
      expect(textFiles(PUBLISHER, robots)).toEqual([expect.stringMatching(/^robots\.txt: /)]);
    }
  });
});
