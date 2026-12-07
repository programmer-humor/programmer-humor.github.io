#!/usr/bin/env node
/**
 * 빌드 타임 프리렌더 — 데브이벤트 유머 API → 정적 HTML (dist/)
 *
 *   node scripts/prerender.mjs           # 실제 API
 *   node scripts/prerender.mjs --local   # humor_data.json (개발용, 한 건 조회 응답의 배열)
 *
 * 유머는 이제 데브이벤트(https://devevent.app/humor)가 맡는다. 이 사이트는 최신 유머 SHOW_COUNT 건만 보여 주고
 * 더 보려는 사람을 데브이벤트로 보낸다. 무한 스크롤 · 페이지 나눔 · 상세 · 태그 페이지는 없다.
 * 브라우저는 API 를 부르지 않는다(서버 CORS 에 이 사이트가 없다). 빌드할 때만 부른다 — 워크플로가 매일 다시 빌드한다.
 *
 * 쓰는 API (로그인 없음)
 *   GET /front/v2/dev-humors?lang=ko        공개 유머 전부(번호 오름차순) — 번호가 큰 것부터 SHOW_COUNT 건을 고른다
 *   GET /front/v2/dev-humors/{id}?lang=ko   한 건(설명 · 이미지 전부 · 출처). 그 사이 숨긴 것은 404 → 건너뛴다
 *
 * 산출물
 *   dist/index.html             ← 유머 SHOW_COUNT 건 + 데브이벤트로 가는 안내
 *   dist/sitemap.xml, robots.txt, 404.html, 정적 파일 복사
 *
 * index.html 이 레이아웃 템플릿이다. 아래 마커를 치환한다.
 *   <!-- prerender:head -->        head 추가분 (JSON-LD)
 *   <!-- prerender:before-feed --> 피드 위
 *   <!-- prerender:feed -->        피드 본문
 *   <!-- prerender:after-feed -->  피드 아래 (데브이벤트 안내)
 */
import { mkdir, writeFile, readFile, cp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

const SITE = {
    origin: 'https://programmer-humor.github.io',
    name: 'Programmer Humor Feed',
    title: '개발자 유머 · 프로그래머 밈 모음 | Programmer Humor Feed',
    description: '개발자를 위한 유머 피드. 코딩과 관련된 재미있는 밈과 짤방을 모았습니다.',
    ogImage: 'https://programmer-humor.github.io/static/cover.jpg',
};

const API = 'https://real-brave-people.p-e.kr/front/v2/dev-humors';
const LANG = 'ko';           // 이 사이트는 한국어 화면이다. ko 목록에는 이미지 글자가 영어인 유머도 들어 있다
const SHOW_COUNT = 10;       // 보여 줄 유머 수

const DEVEVENT = {
    // 들머리 — 데브이벤트 웹이 접속 국가를 보고 /humor/ko 나 /humor/en 으로 보낸다
    humorHome: 'https://devevent.app/humor',
    humorItem: id => `https://devevent.app/humor/${LANG}/${id}`,
};

// 그대로 dist/ 로 복사할 파일·폴더
const STATIC_COPY = ['main.css', 'app.js', 'ads.txt', 'googlee4e66f52d37b17c7.html', '404.html', 'static'];

const useLocal = process.argv.includes('--local');

// ── 데이터 ──────────────────────────────────────────────────────────────

/** 404 는 null (그 사이 숨긴 유머). 그 밖의 실패는 세 번까지 다시 시도하고 던진다 — 빌드가 실패하면 이전 배포가 그대로 남는다 */
async function fetchJson(url, retries = 3) {
    for (let attempt = 1; ; attempt++) {
        try {
            const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
            if (res.status === 404) return null;
            if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
            return await res.json();
        } catch (err) {
            if (attempt >= retries) throw err;
            await new Promise(r => setTimeout(r, 1000 * attempt));
        }
    }
}

async function fetchLatest() {
    if (useLocal) {
        const all = JSON.parse(await readFile(path.join(ROOT, 'humor_data.json'), 'utf8'));
        return all.slice().sort((a, b) => b.id - a.id).slice(0, SHOW_COUNT);
    }
    const list = await fetchJson(`${API}?lang=${LANG}`);
    if (!list || !Array.isArray(list.humors)) throw new Error('유머 목록 응답 모양이 다릅니다');

    // 목록은 번호 오름차순이다. 번호가 클수록 최근에 넣은 것
    const ids = list.humors.map(h => h.id).filter(id => id != null).sort((a, b) => b - a);
    const details = [];
    for (const id of ids) {
        if (details.length >= SHOW_COUNT) break;
        const detail = await fetchJson(`${API}/${id}?lang=${LANG}`);
        if (detail) details.push(detail);
    }
    return details;
}

function normalize(raw) {
    const images = (raw.images ?? [])
        .filter(i => i && i.url)
        .map(i => ({ url: i.url, width: Number(i.width) || null, height: Number(i.height) || null }));
    return {
        id: raw.id,
        title: String(raw.title ?? '').trim(),
        description: String(raw.description ?? '').trim(),
        source: String(raw.source_text ?? '').trim(),
        images,
    };
}

// ── HTML 조각 ───────────────────────────────────────────────────────────

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));
const jsonLd = obj => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

function articleHTML(item, { eager = false, lcp = false } = {}) {
    const alt = item.title || '개발자 유머 이미지';
    const many = item.images.length > 1;
    const slides = item.images.map((img, i) => {
        const suffix = many ? ` (${i + 1}/${item.images.length})` : '';
        const first = eager && i === 0;
        // 가로 · 세로를 적어 두면 이미지가 오기 전에 자리를 잡는다 (CLS)
        const size = img.width && img.height ? ` width="${img.width}" height="${img.height}"` : '';
        return `
                <div class="swiper-slide">
                    <img src="${esc(img.url)}" alt="${esc(alt + suffix)}"${size} loading="${first ? 'eager' : 'lazy'}"${first && lcp ? ' fetchpriority="high"' : ''} decoding="async" onclick="openModal(this.src)">
                </div>`;
    }).join('');
    // 한 장이면 넘기기 단추 · 점을 그리지 않는다 (app.js 도 Swiper 를 붙이지 않는다)
    const controls = many ? `
                <div class="swiper-pagination"></div>
                <div class="swiper-button-next"></div>
                <div class="swiper-button-prev"></div>` : '';

    const title = item.title
        ? `\n            <h2><a href="${esc(DEVEVENT.humorItem(item.id))}">${esc(item.title)}</a></h2>`
        : '';
    const body = item.description ? `\n            <p>${esc(item.description)}</p>` : '';
    const source = item.source ? `\n            <p class="feed-item__source">출처 · ${esc(item.source)}</p>` : '';

    return `
        <article class="feed-item" data-humor-id="${esc(item.id)}">${title}${body}
            <div class="swiper">
                <div class="swiper-wrapper">${slides}
                </div>${controls}
            </div>${source}
        </article>`;
}

function moreHumorHTML() {
    return `
        <section class="more-humor" aria-labelledby="more-humor-title">
            <h2 id="more-humor-title" class="more-humor__title">더 많은 유머는 데브이벤트에서</h2>
            <p class="more-humor__lead">개발자 유머가 데브이벤트로 이사했어요. 새 유머도 거기에 올라와요.</p>
            <a class="more-humor__button" href="${esc(DEVEVENT.humorHome)}">데브이벤트 유머 보러 가기 ›</a>
        </section>`;
}

// ── 템플릿 치환 ─────────────────────────────────────────────────────────

function setTag(html, pattern, replacement) {
    if (!pattern.test(html)) throw new Error(`index.html 템플릿에서 찾을 수 없음: ${pattern}`);
    return html.replace(pattern, replacement);
}

function renderPage(tpl, p) {
    let html = tpl;
    html = setTag(html, /<title>[^<]*<\/title>/, `<title>${esc(p.title)}</title>`);
    html = setTag(html, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE.origin}${p.path}">`);
    html = setTag(html, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(p.description)}">`);
    html = setTag(html, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(p.ogTitle ?? p.title)}">`);
    html = setTag(html, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(p.description)}">`);
    html = setTag(html, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${SITE.origin}${p.path}">`);

    // 첫 화면은 사이트 이름이 페이지 제목이다
    html = setTag(html, /<p class="site-title">([\s\S]*?)<\/p>/, '<h1 class="site-title">$1</h1>');

    html = setTag(html, /<!-- prerender:head -->/, p.headExtra ?? '');
    html = setTag(html, /<!-- prerender:before-feed -->/, p.beforeFeed ?? '');
    html = setTag(html, /<!-- prerender:feed -->/, p.feed ?? '');
    html = setTag(html, /<!-- prerender:after-feed -->/, p.afterFeed ?? '');
    return html;
}

// ── main ────────────────────────────────────────────────────────────────

const t0 = Date.now();
const tpl = await readFile(path.join(ROOT, 'index.html'), 'utf8');
const items = (await fetchLatest()).map(normalize).filter(it => it.id != null && it.images.length > 0);

await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });

await writeFile(path.join(DIST, 'index.html'), renderPage(tpl, {
    path: '/',
    title: SITE.title,
    ogTitle: SITE.title.replace(/ \| .*$/, ''),
    description: SITE.description,
    headExtra: jsonLd({
        '@context': 'https://schema.org', '@type': 'WebSite',
        name: SITE.name, url: `${SITE.origin}/`, description: SITE.description, inLanguage: 'ko',
    }),
    feed: items.map((it, i) => articleHTML(it, { eager: i < 2, lcp: i === 0 })).join(''),
    afterFeed: moreHumorHTML(),
}));

// 예전 상세 · 페이지 · 태그 주소는 없어졌다. 사이트맵에는 첫 화면만 둔다
await writeFile(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE.origin}/</loc></url>
</urlset>
`);
await writeFile(path.join(DIST, 'robots.txt'), `User-agent: *
Allow: /

Sitemap: ${SITE.origin}/sitemap.xml
`);
await writeFile(path.join(DIST, '.nojekyll'), '');

for (const name of STATIC_COPY) {
    const src = path.join(ROOT, name);
    if (existsSync(src)) await cp(src, path.join(DIST, name), { recursive: true });
}

console.log(`prerender 완료 (${Date.now() - t0}ms, ${useLocal ? 'humor_data.json' : 'API'})
  보여 준 유머  ${items.length} / ${SHOW_COUNT}  (번호 ${items.map(it => it.id).join(', ') || '없음'})
  더 보기       ${DEVEVENT.humorHome}
  → ${path.relative(process.cwd(), DIST)}/`);
