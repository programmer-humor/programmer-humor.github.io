import { HumorRoute, humorHomePath, humorItemPath } from 'lib/utils/humor/lang';
import { scopeOrder, seededShuffle } from 'lib/utils/humor/order';
import { buildQueue, indexOfId } from 'lib/utils/humor/queue';
import { humorTopicBySlug } from 'lib/utils/humor/topics';
import {
  buildViewerModel,
  HumorViewerModel,
  pickSameTopic,
} from 'lib/utils/humor/view';
import {
  HumorLang,
  HumorListItem,
  HumorListResponse,
  HumorTopic,
} from 'model/humor';

// /humor/{lang}/... 의 getServerSideProps 가 목록 한 번으로 정하는 것(설계 15.5): 어느 유머를 그릴지, 그 둘레(대기 줄 ·
// 전체 목록 · 이전 · 다음 · 같은 주제). 서버는 본 기록을 모르므로 그날 순서 그대로 첫 장에서 연다.

// 크게 보기: 이전 · 다음은 전체 범위의 그날 순서, 아래 "같은 주제" 카드 줄
export interface HumorFullModel {
  prevId: number | null;
  nextId: number | null;
  firstId: number;
  same: HumorListItem[];
}

export type HumorPageResolve =
  | { kind: 'notFound' }
  | { kind: 'redirect'; destination: string }
  | { kind: 'empty' }
  | {
      kind: 'ok';
      currentId: number;
      viewer: HumorViewerModel | null;
      full: HumorFullModel | null;
    };

// 넘겨 보기의 범위: 주제 화면 · ?topic= 이면 그 주제, 아니면 전체
export const scopeTopicOf = (route: HumorRoute): HumorTopic | null => {
  if (route.kind === 'topic' || route.kind === 'item') {
    return route.topic ? humorTopicBySlug(route.topic)?.topic ?? null : null;
  }
  return null;
};

export const buildFullModel = <T extends HumorListItem>(
  ordered: readonly T[],
  humors: readonly HumorListItem[],
  pos: number
): HumorFullModel => {
  const current = ordered[pos];
  return {
    prevId: pos > 0 ? ordered[pos - 1].id : null,
    nextId: pos < ordered.length - 1 ? ordered[pos + 1].id : null,
    firstId: ordered[0].id,
    same: pickSameTopic(humors, current.id, current.topics[0], seededShuffle),
  };
};

export const resolveHumorPage = (
  list: HumorListResponse,
  lang: HumorLang,
  route: HumorRoute,
  day: string
): HumorPageResolve => {
  const humors = Array.isArray(list.humors) ? list.humors : [];
  const hasId = (id: number) => humors.some((h) => h.id === id);

  if (route.kind === 'item' || route.kind === 'full') {
    // 없는 번호 · 숨긴 것 · 영어 화면의 한국어 이미지 유머는 목록에 없다(설계 10.4 · 10.5)
    if (!hasId(route.id)) return { kind: 'notFound' };
  }
  if (!humors.length) {
    return route.kind === 'home'
      ? { kind: 'empty' }
      : { kind: 'redirect', destination: humorHomePath(lang) };
  }

  if (route.kind === 'full') {
    const ordered = scopeOrder(humors, day, null);
    const pos = indexOfId(ordered, route.id);
    return {
      kind: 'ok',
      currentId: route.id,
      viewer: null,
      full: buildFullModel(ordered, humors, pos),
    };
  }

  const topic = scopeTopicOf(route);
  const ordered = scopeOrder(humors, day, topic);
  if (!ordered.length) {
    // 이 언어에 0건인 주제(영어의 한국 한정 등): 그 언어의 첫 화면으로
    return { kind: 'redirect', destination: humorHomePath(lang) };
  }
  let pos = 0;
  if (route.kind === 'item') {
    pos = indexOfId(ordered, route.id);
    // 번호가 그 주제에 없으면 ?topic 을 버리고 전체로(설계 10.1 "주제")
    if (pos < 0) {
      return { kind: 'redirect', destination: humorItemPath(lang, route.id) };
    }
  }
  const queue = buildQueue(ordered, null);
  return {
    kind: 'ok',
    currentId: queue.list[pos].id,
    viewer: buildViewerModel(queue, pos, null),
    full: null,
  };
};
