// 문서 머리(pages/_document)가 화면마다 다르게 정하는 것: 화면 종류 · <html lang> · 들머리의 언어 넘기기

export type DocumentKind = 'humor' | 'entry' | 'other';

/** page 는 __NEXT_DATA__.page(주소가 아니라 pages 파일의 길). 광고는 humor 에만, 언어 넘기기는 entry 에만 싣는다 */
export const documentKind = (page: string): DocumentKind => {
  if (page === '/' || page === '/humor') return 'entry';
  return page.startsWith('/humor/') ? 'humor' : 'other';
};

export const documentLang = (page: string, pageProps: unknown): 'ko' | 'en' =>
  documentKind(page) === 'humor' &&
  (pageProps as { lang?: unknown } | undefined)?.lang === 'en'
    ? 'en'
    : 'ko';

/** 브라우저 언어에 한국어가 하나라도 있으면 /humor/ko/, 없으면 /humor/en/. 유입 표시(utm)가 남게 쿼리와 해시를 이어 붙인다 */
export const ENTRY_REDIRECT_SCRIPT = `(function(){try{var l=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||''];var ko=false;for(var i=0;i<l.length;i++){if(/^ko(-|_|$)/i.test(l[i]||'')){ko=true;}}location.replace((ko?'/humor/ko/':'/humor/en/')+location.search+location.hash);}catch(e){location.replace('/humor/ko/'+location.search+location.hash);}})();`;
