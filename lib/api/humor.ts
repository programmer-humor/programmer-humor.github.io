import { HumorLang } from 'model/humor';

import site from '../../site.config.json';

// 브라우저용 유머 조회. 목록 · 한 건은 빌드 때 받아 둔 같은 출처의 정적 파일(public/data/humor)을 읽고,
// API 서버를 직접 부르는 것은 웃겼어요 집계뿐이다.

export const humorListPath = (lang: HumorLang): string =>
  `/data/humor/${lang}/list.json`;

export const humorDetailPath = (id: number, lang: HumorLang): string =>
  `/data/humor/${lang}/${id}.json`;

export const humorLolUrl = (id: number): string =>
  `${site.apiBase}/front/v2/dev-humors/${id}/lol`;

// 200이 아니면 응답을 던진다(SWR 이 error 로 받는다)
export const getHumorJson = async <T>(url: string): Promise<T> => {
  const response = await fetch(url);
  if (response.status !== 200) throw response;
  return (await response.json()) as T;
};

// 웃겼어요 · 취소. 실패(429 · CORS · 닿지 못함)해도 화면은 그대로 둔다
export const sendHumorLol = async (id: number, on: boolean): Promise<void> => {
  try {
    await fetch(humorLolUrl(id), { method: on ? 'POST' : 'DELETE' });
  } catch {
    // 알리지 않는다
  }
};
