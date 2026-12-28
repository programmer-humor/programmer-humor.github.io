import { HumorListItem, HumorTopic } from 'model/humor';
import {
  indexPageCount,
  indexPageNumbers,
  indexPageOf,
  indexPageRange,
  clampIndexPage,
} from 'lib/utils/humor/paging';
import {
  HumorQueue,
  indexOfId,
  resumeNote,
  ResumeNote,
  stripWindow,
} from 'lib/utils/humor/queue';

// 넘겨 보기 화면에 그릴 것(설계 15.5). 서버는 본 기록 없이(seen = null), 브라우저는 마운트 뒤 본 기록으로 다시 만든다.
// props 에는 이것만 넣는다(전체 목록을 통째로 넣지 않는다)

export interface HumorStripItem {
  id: number;
  title: string;
  thumb: string;
  /** 범위 안의 자리(0부터) */
  pos: number;
  seen: boolean;
}

export interface HumorIndexItem {
  id: number;
  title: string;
  pos: number;
  seen: boolean;
}

export interface HumorViewerModel {
  currentId: number;
  pos: number;
  total: number;
  prevId: number | null;
  nextId: number | null;
  firstId: number;
  strip: HumorStripItem[];
  index: {
    page: number;
    pageCount: number;
    numbers: number[];
    from: number;
    to: number;
    items: HumorIndexItem[];
  };
  resume: ResumeNote;
}

// 지금 장의 자리: 번호가 없으면 대기 줄의 시작 자리, 번호가 범위에 없으면 -1
export const locateInQueue = <T extends { id: number }>(
  queue: HumorQueue<T>,
  id: number | null
): number => (id === null ? queue.start : indexOfId(queue.list, id));

export const buildViewerModel = (
  queue: HumorQueue<HumorListItem>,
  pos: number,
  seen: ReadonlySet<number> | null,
  indexPage: number | null = null
): HumorViewerModel => {
  const { list } = queue;
  const has = (id: number) => (seen ? seen.has(id) : false);
  const { from, to } = stripWindow(list.length, pos);
  const page =
    indexPage === null
      ? indexPageOf(pos)
      : clampIndexPage(indexPage, list.length);
  const range = indexPageRange(page, list.length);
  return {
    currentId: list[pos].id,
    pos,
    total: list.length,
    prevId: pos > 0 ? list[pos - 1].id : null,
    nextId: pos < list.length - 1 ? list[pos + 1].id : null,
    firstId: list[0].id,
    strip: list.slice(from, to).map((h, i) => ({
      id: h.id,
      title: h.title,
      thumb: h.thumb_url,
      pos: from + i,
      seen: has(h.id),
    })),
    index: {
      page,
      pageCount: indexPageCount(list.length),
      numbers: indexPageNumbers(page, list.length),
      from: range.from,
      to: range.to,
      items: list.slice(range.from, range.to).map((h, i) => ({
        id: h.id,
        title: h.title,
        pos: range.from + i,
        seen: has(h.id),
      })),
    },
    resume: seen ? resumeNote(queue, pos) : null,
  };
};

// 크게 보기의 "같은 주제": 대표 주제의 다른 유머(유머마다 고정된 씨앗으로 섞음), 12장까지
export const SAME_TOPIC_LIMIT = 12;

export const pickSameTopic = (
  humors: readonly HumorListItem[],
  id: number,
  topic: HumorTopic | undefined,
  shuffle: (items: HumorListItem[], seed: string) => HumorListItem[]
): HumorListItem[] => {
  if (!topic) return [];
  const others = humors.filter((h) => h.id !== id && h.topics.includes(topic));
  return shuffle(others, `same-${id}`).slice(0, SAME_TOPIC_LIMIT);
};
