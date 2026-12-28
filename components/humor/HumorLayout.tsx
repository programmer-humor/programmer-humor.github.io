import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import classNames from 'classnames/bind';

import Link from 'next/link';

import ThemeToggle from 'components/common/theme-toggle/ThemeToggle';
import HumorLogo from 'components/humor/HumorLogo';
import { CheckIcon, RandomIcon } from 'components/humor/icons';
import { humorHomePath, pickText } from 'lib/utils/humor/lang';
import { HumorLang } from 'model/humor';

import site from '../../site.config.json';

import style from './HumorLayout.module.scss';

const cx = classNames.bind(style);

// Programmer Humor 의 틀(설계 10.3 · 15.3): 머리띠(로고 · 언어 · 밝게/어둡게 · 아무거나) / 본문 / 푸터 / 알림.
// Dev Event 의 Layout 을 쓰지 않는다 — StickerDefs · 공지 띠 · 소식 받기 · 로그인 창 · Dev Event 메뉴가 없다.

interface HumorToastValue {
  say: (message: string) => void;
}

const HumorToastContext = createContext<HumorToastValue>({
  say: () => undefined,
});

export const useHumorToast = () => useContext(HumorToastContext);

interface HumorLayoutProps {
  lang: HumorLang;
  /** 언어 단추가 가는 곳(같은 화면의 다른 언어 주소) */
  langHref: Record<HumorLang, string>;
  /** 머리띠의 아무거나. 없으면(오류 화면) 단추를 그리지 않는다 */
  onRandom?: () => void;
  /** 로고 · 언어 단추가 화면 안 이동 대신 문서를 새로 받는다. 광고 스크립트가 없는 문서(404)에서 유머 화면으로 나갈 때 켠다 */
  loadNewDocument?: boolean;
  children: ReactNode;
}

const LangToggle = ({
  lang,
  langHref,
  loadNewDocument,
}: Pick<HumorLayoutProps, 'lang' | 'langHref' | 'loadNewDocument'>) => {
  const Anchor = loadNewDocument ? 'a' : Link;
  return (
    <div className={cx('lang')} role="group" aria-label="Language">
      <Anchor
        href={langHref.ko}
        className={cx({ on: lang === 'ko' })}
        aria-current={lang === 'ko' ? 'true' : undefined}
        lang={lang}
      >
        <span className={cx('full')}>{pickText(lang, '한국어', 'Korean')}</span>
        <span className={cx('abbr')}>KO</span>
      </Anchor>
      <Anchor
        href={langHref.en}
        className={cx({ on: lang === 'en' })}
        aria-current={lang === 'en' ? 'true' : undefined}
        lang="en"
      >
        <span className={cx('full')}>English</span>
        <span className={cx('abbr')}>EN</span>
      </Anchor>
    </div>
  );
};

// 알림("링크가 복사되었습니다"). 화면이 머리띠 · 본문을 그리기 전에 쓸 수 있게 틀보다 바깥에 둔다
export const HumorToastProvider = ({ children }: { children: ReactNode }) => {
  // 사라지는 동안에도 글자가 남아 있게 글과 보임을 따로 든다
  const [toast, setToast] = useState({ message: '', visible: false });
  const timer = useRef<number>(undefined);

  const say = useCallback((message: string) => {
    window.clearTimeout(timer.current);
    setToast({ message, visible: true });
    timer.current = window.setTimeout(
      () => setToast((prev) => ({ ...prev, visible: false })),
      1800
    );
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <HumorToastContext.Provider value={{ say }}>
      {children}
      <div
        className={cx('toast', { on: toast.visible })}
        role="status"
        aria-live="polite"
      >
        {toast.message && (
          <>
            <CheckIcon />
            <span>{toast.message}</span>
          </>
        )}
      </div>
    </HumorToastContext.Provider>
  );
};

const HumorLayout = ({
  lang,
  langHref,
  onRandom,
  loadNewDocument = false,
  children,
}: HumorLayoutProps) => {
  // 서버가 보낸 HTML 의 <html lang> 은 _document 가 맞춘다. 화면 안에서 언어를 바꿔 옮겨 오면(문서는 다시 그려지지 않는다) 여기서 맞추고,
  // 유머를 떠나면 사이트의 값으로 되돌린다
  useEffect(() => {
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.lang = 'ko';
    };
  }, [lang]);

  const home = humorHomePath(lang);
  const Anchor = loadNewDocument ? 'a' : Link;

  return (
    <div className={cx('root')}>
      <header className={cx('header')}>
        <div className={cx('container', 'header__inner')}>
          <Anchor
            href={home}
            className={cx('logo')}
            aria-label="Programmer Humor"
          >
            <HumorLogo className={cx('logo__mark')} />
          </Anchor>
          <div className={cx('header__right')}>
            <LangToggle
              lang={lang}
              langHref={langHref}
              loadNewDocument={loadNewDocument}
            />
            <ThemeToggle
              className={cx('theme')}
              label={pickText(
                lang,
                '밝은 화면, 어두운 화면 바꾸기',
                'Switch between light and dark'
              )}
            />
            {onRandom && (
              <button
                type="button"
                className={cx('random')}
                onClick={onRandom}
                aria-label={pickText(
                  lang,
                  '아무거나 보기',
                  'Show me a random one'
                )}
                aria-keyshortcuts="R"
              >
                <RandomIcon />
                <span>{pickText(lang, '아무거나', 'Random')}</span>
                <kbd>R</kbd>
              </button>
            )}
          </div>
        </div>
      </header>
      <main className={cx('main')}>{children}</main>
      <footer className={cx('footer')}>
        <div className={cx('container', 'footer__inner')}>
          <div className={cx('footer__column')}>
            <Anchor
              href={home}
              className={cx('logo', 'logo--footer')}
              aria-label="Programmer Humor"
            >
              <HumorLogo className={cx('logo__mark')} />
            </Anchor>
            <p className={cx('footer__desc')}>
              {pickText(
                lang,
                '개발자라서 웃긴 짤을 만나보세요.',
                'Discover memes only developers find funny.'
              )}
            </p>
            <p className={cx('footer__copyright')}>
              {pickText(
                lang,
                'ⓒ 2026 Programmer Humor · 이미지의 권리는 각 원작자에게 있습니다.',
                'ⓒ 2026 Programmer Humor · Images belong to their original creators.'
              )}
            </p>
          </div>
          <div className={cx('footer__row')}>
            <a
              className={cx('footer__link')}
              href={site.privacyUrl}
              target="_blank"
              rel="noopener"
            >
              {pickText(lang, '개인정보 처리방침', 'Privacy')}
            </a>
            <LangToggle
              lang={lang}
              langHref={langHref}
              loadNewDocument={loadNewDocument}
            />
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HumorLayout;
