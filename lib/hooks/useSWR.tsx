import useSWR from 'swr';

import { getHumorJson, humorDetailPath, humorListPath } from 'lib/api/humor';
import { HumorDetail, HumorLang, HumorListResponse } from 'model/humor';

// Programmer Humor: 한 언어의 목록 전체(설계 15.5). 서버는 화면에 그릴 것만 props 로 내리므로 마운트 뒤에 받는다
const useHumorList = (lang: HumorLang) => {
  const { data, error, mutate } = useSWR<HumorListResponse>(
    humorListPath(lang),
    getHumorJson,
    {
      shouldRetryOnError: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      revalidateIfStale: false,
    }
  );
  return {
    humorList: data,
    isError: Boolean(error),
    reload: () => mutate(),
  };
};

// Programmer Humor: 유머 하나의 설명 · 이미지. id 가 null 이면 받지 않는다.
// SSR 이 받은 유머(fallback.id 가 같을 때)만 fallbackData 로 쓴다 — 넘기는 동안 앞 장의 글이 보이지 않게
const useHumor = (
  id: number | null,
  lang: HumorLang,
  fallback: HumorDetail | null
) => {
  const { data, error } = useSWR<HumorDetail>(
    id ? humorDetailPath(id, lang) : null,
    getHumorJson,
    {
      fallbackData: fallback && fallback.id === id ? fallback : undefined,
      shouldRetryOnError: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
    }
  );
  return {
    humor: data,
    isLoading: Boolean(id) && !error && !data,
    isError: Boolean(error),
  };
};

export { useHumorList, useHumor };
