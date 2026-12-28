import { documentKind, documentLang, ENTRY_REDIRECT_SCRIPT } from 'lib/site/document';

// 들머리 스크립트를 가짜 navigator · location 으로 돌려 넘어간 주소를 본다
const run = (nav: unknown, { search = '', hash = '' } = {}): string => {
  const location = { search, hash, replace: jest.fn() };
  new Function('navigator', 'location', ENTRY_REDIRECT_SCRIPT)(nav, location);
  return location.replace.mock.calls[0][0];
};

describe('문서 머리', () => {
  it('화면 종류: 유머 화면 · 들머리 · 그 밖(404)', () => {
    expect(documentKind('/humor/[lang]/[[...slug]]')).toBe('humor');
    expect(documentKind('/')).toBe('entry');
    expect(documentKind('/humor')).toBe('entry');
    expect(documentKind('/404')).toBe('other');
    expect(documentKind('/_error')).toBe('other');
  });

  it('<html lang>: 영어 유머 화면만 en', () => {
    expect(documentLang('/humor/[lang]/[[...slug]]', { lang: 'en' })).toBe('en');
    expect(documentLang('/humor/[lang]/[[...slug]]', { lang: 'ko' })).toBe('ko');
    expect(documentLang('/', { lang: 'en' })).toBe('ko');
    expect(documentLang('/404', undefined)).toBe('ko');
  });

  it('들머리: 브라우저 언어에 한국어가 하나라도 있으면 ko, 없으면 en', () => {
    expect(run({ languages: ['ko-KR', 'en'] })).toBe('/humor/ko/');
    expect(run({ languages: ['en-US', 'ko'] })).toBe('/humor/ko/');
    expect(run({ languages: ['en-US', 'ja'] })).toBe('/humor/en/');
    expect(run({ languages: ['kok-IN'] })).toBe('/humor/en/');
  });

  it('들머리: 언어 목록이 없거나 비어도 멈추지 않는다', () => {
    expect(run({ language: 'ko' })).toBe('/humor/ko/');
    expect(run({ languages: [], language: 'en-GB' })).toBe('/humor/en/');
    expect(run({})).toBe('/humor/en/');
    // navigator 를 읽다 예외가 나면 스크립트 없는 방문자와 같은 곳으로
    expect(run(undefined)).toBe('/humor/ko/');
  });

  it('들머리: 쿼리와 해시를 이어 붙여 넘긴다', () => {
    const from = { search: '?utm_source=test', hash: '#x' };
    expect(run({ languages: ['ko-KR'] }, from)).toBe('/humor/ko/?utm_source=test#x');
    expect(run({ languages: ['en-US'] }, from)).toBe('/humor/en/?utm_source=test#x');
    expect(run(undefined, from)).toBe('/humor/ko/?utm_source=test#x');
  });

  it('들머리: 쿼리와 해시가 없으면 언어 첫 화면의 주소 그대로 넘긴다', () => {
    expect(run({ languages: ['ko-KR'] }, { search: '', hash: '' })).toBe('/humor/ko/');
    expect(run({ languages: ['en-US'] }, { search: '', hash: '' })).toBe('/humor/en/');
  });
});
