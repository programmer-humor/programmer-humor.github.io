/** <script type="application/ld+json"> 안에 넣을 문자열. `<`를 이스케이프해 태그 탈출을 막는다. */
export const serializeJsonLd = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, '\\u003c');
