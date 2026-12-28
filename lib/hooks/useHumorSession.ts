import { useCallback, useEffect, useRef, useState } from 'react';

import { sendHumorLol } from 'lib/api/humor';
import { useHumorList } from 'lib/hooks/useSWR';
import { scopeOrder } from 'lib/utils/humor/order';
import { buildQueue, HumorQueue } from 'lib/utils/humor/queue';
import {
  addId,
  HUMOR_LOL_KEY,
  HUMOR_SEEN_KEY,
  readIds,
  toggleId,
} from 'lib/utils/humor/storage';
import { HumorLang, HumorListItem, HumorTopic } from 'model/humor';

// 넘겨 보기 · 크게 보기가 함께 쓰는 브라우저 쪽 상태(설계 15.5): 목록 전체 · 본 기록 · 웃겼어요 · 범위별 대기 줄.
// 서버는 본 기록을 모르므로 마운트 전에는 ready 가 false 이고, 화면은 서버가 내린 모델을 그대로 그린다(하이드레이션이 어긋나지 않게).

export interface HumorSession {
  /** 마운트했고 목록 전체를 받았다 — 이때부터 화면을 브라우저의 대기 줄로 그린다 */
  ready: boolean;
  humors: HumorListItem[] | null;
  seen: ReadonlySet<number>;
  lol: ReadonlySet<number>;
  /** 범위의 대기 줄. 처음 부를 때 그때의 본 기록으로 한 번만 세운다(넘기는 동안 순서가 흔들리지 않게) */
  queueFor: (topic: HumorTopic | null) => HumorQueue<HumorListItem> | null;
  markSeen: (id: number) => void;
  toggleLol: (id: number) => void;
}

export const useHumorSession = (lang: HumorLang, day: string): HumorSession => {
  const { humorList } = useHumorList(lang);
  const [mounted, setMounted] = useState(false);
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set());
  const [lol, setLol] = useState<ReadonlySet<number>>(() => new Set());
  const queues = useRef(new Map<string, HumorQueue<HumorListItem>>());
  const humors =
    humorList && Array.isArray(humorList.humors) ? humorList.humors : null;

  useEffect(() => {
    setSeen(new Set(readIds(HUMOR_SEEN_KEY)));
    setLol(new Set(readIds(HUMOR_LOL_KEY)));
    setMounted(true);
  }, []);

  const ready = mounted && humors !== null;

  const queueFor = useCallback(
    (topic: HumorTopic | null) => {
      if (!ready || !humors) return null;
      const key = topic ?? 'all';
      let queue = queues.current.get(key);
      if (!queue) {
        // 다른 범위에서 이번에 본 것까지 담긴 저장값으로 세운다(시안의 DH.seen 과 같다)
        queue = buildQueue(
          scopeOrder(humors, day, topic),
          new Set(readIds(HUMOR_SEEN_KEY))
        );
        queues.current.set(key, queue);
      }
      return queue;
    },
    [ready, humors, day]
  );

  const markSeen = useCallback((id: number) => {
    addId(HUMOR_SEEN_KEY, id);
    setSeen((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const toggleLol = useCallback((id: number) => {
    const on = toggleId(HUMOR_LOL_KEY, id);
    setLol((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
    sendHumorLol(id, on);
  }, []);

  return { ready, humors, seen, lol, queueFor, markSeen, toggleLol };
};
