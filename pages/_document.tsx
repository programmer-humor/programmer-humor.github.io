import Document, { Head, Html, Main, NextScript } from 'next/document';

import {
  documentKind,
  documentLang,
  ENTRY_REDIRECT_SCRIPT,
} from 'lib/site/document';

import site from '../site.config.json';

// 광고 · 분석 · 인증 태그는 옛 index.html 의 것과 글자까지 같다. 값은 site.config.json 에서 읽는다

const GTM_SCRIPT = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','${site.gtmId}');`;

const GA_SCRIPT = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());

        gtag('config', '${site.gaId}');
    `;

// 화면이 번쩍이지 않게 React 가 뜨기 전에 테마를 정한다
const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem('dev-event:theme');var t=s||(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;

class MyDocument extends Document {
  render() {
    const { page, props } = this.props.__NEXT_DATA__;
    const kind = documentKind(page);
    const lang = documentLang(page, props?.pageProps);

    return (
      <Html lang={lang}>
        <Head>
          {kind === 'entry' && (
            <>
              <script
                dangerouslySetInnerHTML={{ __html: ENTRY_REDIRECT_SCRIPT }}
              />
              <noscript>
                <meta httpEquiv="refresh" content="0;url=/humor/ko/" />
              </noscript>
            </>
          )}
          <script dangerouslySetInnerHTML={{ __html: GTM_SCRIPT }} />
          <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
          <link
            rel="preconnect"
            href="https://cdn.jsdelivr.net"
            crossOrigin="anonymous"
          />
          <link
            rel="stylesheet"
            href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
          />
          <meta property="og:site_name" content="Programmer Humor" />
          <link rel="icon" href="/static/favicon.svg" />
          <meta
            name="google-site-verification"
            content={site.googleSiteVerification}
          />
          <meta name="google-adsense-account" content={site.adsenseClient} />
          {/* 자동 광고는 유머 화면에만. 들머리 · 404 에는 싣지 않는다 */}
          {kind === 'humor' && (
            <script
              async
              src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${site.adsenseClient}`}
              crossOrigin="anonymous"
            />
          )}
          <script
            async
            src={`https://www.googletagmanager.com/gtag/js?id=${site.gaId}`}
          />
          <script dangerouslySetInnerHTML={{ __html: GA_SCRIPT }} />
        </Head>
        <body>
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${site.gtmId}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default MyDocument;
