import {
  errorPageLang,
  humorFullPath,
  humorItemPath,
  HumorRoute,
  humorRoutePath,
  readHumorLang,
  readHumorPath,
  readHumorRoute,
  shownInLang,
  switchHumorLangPath,
} from 'lib/utils/humor/lang';

describe('유머 주소', () => {
  it('언어는 ko · en 만', () => {
    expect(readHumorLang('ko')).toBe('ko');
    expect(readHumorLang('en')).toBe('en');
    expect(readHumorLang('fr')).toBeNull();
    expect(readHumorLang('KO')).toBeNull();
    expect(readHumorLang(undefined)).toBeNull();
  });

  it('화면 주소를 읽는다', () => {
    expect(readHumorRoute(undefined)).toEqual({ kind: 'home' });
    expect(readHumorRoute(['143'])).toEqual({
      kind: 'item',
      id: 143,
      topic: null,
    });
    expect(readHumorRoute(['143'], 'git')).toEqual({
      kind: 'item',
      id: 143,
      topic: 'git',
    });
    expect(readHumorRoute(['143', 'full'])).toEqual({ kind: 'full', id: 143 });
    expect(readHumorRoute(['topics', 'git'])).toEqual({
      kind: 'topic',
      topic: 'git',
    });
  });

  it('모르는 모양 · 없는 주제는 null(404), 모르는 ?topic 은 버린다', () => {
    expect(readHumorRoute(['abc'])).toBeNull();
    expect(readHumorRoute(['0'])).toBeNull();
    expect(readHumorRoute(['0143'])).toBeNull();
    expect(readHumorRoute(['143', 'full', 'x'])).toBeNull();
    expect(readHumorRoute(['143', 'zoom'])).toBeNull();
    expect(readHumorRoute(['topics'])).toBeNull();
    expect(readHumorRoute(['topics', 'nope'])).toBeNull();
    expect(readHumorRoute(['topics', 'GIT'])).toBeNull();
    expect(readHumorRoute(['143'], 'nope')).toEqual({
      kind: 'item',
      id: 143,
      topic: null,
    });
  });

  it('만든 주소를 다시 읽으면 같은 화면', () => {
    const routes = [
      { kind: 'home' as const },
      { kind: 'topic' as const, topic: 'qa' },
      { kind: 'item' as const, id: 7, topic: null },
      { kind: 'item' as const, id: 7, topic: 'ai' },
      { kind: 'full' as const, id: 7 },
    ];
    for (const route of routes) {
      expect(readHumorPath(humorRoutePath('en', route))).toEqual({
        lang: 'en',
        route,
      });
    }
    expect(readHumorPath('/humor/fr/1')).toBeNull();
    expect(readHumorPath('/events')).toBeNull();
    expect(readHumorPath('/humor/ko/1#x')).toEqual({
      lang: 'ko',
      route: { kind: 'item', id: 1, topic: null },
    });
  });

  it('대표 주소에는 ?topic 이 없다', () => {
    expect(humorItemPath('ko', 143)).toBe('/humor/ko/143/');
    expect(humorItemPath('ko', 143, 'git')).toBe('/humor/ko/143/?topic=git');
    expect(humorFullPath('en', 143)).toBe('/humor/en/143/full/');
  });

  it('언어 단추: 같은 화면의 다른 언어 주소. 그 언어에 없는 유머 · 0건인 주제면 그 언어의 첫 화면', () => {
    const item: HumorRoute = { kind: 'item', id: 143, topic: 'git' };
    const enTopics = ['work', 'git'];
    expect(switchHumorLangPath('en', item, true, enTopics)).toBe('/humor/en/143/?topic=git');
    expect(switchHumorLangPath('en', item, false, enTopics)).toBe('/humor/en/');
    expect(switchHumorLangPath('en', { kind: 'full', id: 9 }, false, enTopics)).toBe('/humor/en/');
    expect(switchHumorLangPath('ko', { kind: 'full', id: 9 }, true, enTopics)).toBe('/humor/ko/9/full/');
    expect(switchHumorLangPath('ko', { kind: 'home' }, true, [])).toBe('/humor/ko/');
    expect(switchHumorLangPath('en', { kind: 'topic', topic: 'git' }, true, enTopics)).toBe('/humor/en/topics/git/');
    // 영어에 0건인 주제: 그 주제의 페이지가 없으므로(404) 첫 화면으로 보낸다
    expect(switchHumorLangPath('en', { kind: 'topic', topic: 'korea' }, true, enTopics)).toBe('/humor/en/');
  });

  it('끝에 / 가 붙은 주소도 같은 화면으로 읽는다', () => {
    expect(readHumorPath('/humor/ko/')).toEqual({ lang: 'ko', route: { kind: 'home' } });
    expect(readHumorPath('/humor/ko/143/?topic=git')).toEqual({
      lang: 'ko',
      route: { kind: 'item', id: 143, topic: 'git' },
    });
    expect(readHumorPath('/humor/en/143/full/')).toEqual({ lang: 'en', route: { kind: 'full', id: 143 } });
    expect(readHumorPath('/humor/ko/topics/git/')).toEqual({ lang: 'ko', route: { kind: 'topic', topic: 'git' } });
  });

  it('404 화면의 언어: 주소가 /humor/en 아래면 영어, 그 밖에는 한국어', () => {
    expect(errorPageLang('/humor/en/999/')).toBe('en');
    expect(errorPageLang('/humor/en')).toBe('en');
    expect(errorPageLang('/humor/ko/999/')).toBe('ko');
    expect(errorPageLang('/humor/english/')).toBe('ko');
    expect(errorPageLang('/nothing')).toBe('ko');
    expect(errorPageLang('')).toBe('ko');
  });

  it('영어 화면에는 이미지 속 글자가 한국어인 유머가 없다', () => {
    expect(shownInLang('en', 'KO')).toBe(false);
    expect(shownInLang('en', 'EN')).toBe(true);
    expect(shownInLang('en', 'NONE')).toBe(true);
    expect(shownInLang('ko', 'KO')).toBe(true);
  });
});
