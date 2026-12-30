import fs from 'fs';
import os from 'os';
import path from 'path';

import { collectHumorData, droppedLine, writeHumorData } from 'scripts/lib/humorData';

type Reply = { status: number; data?: unknown };

const P = '/front/v2/dev-humors';
const item = (id: number, topics: string[]) => ({
  id, title: `t${id}`, thumb_url: `https://img.example/${id}.jpg`, image_count: 1, topics,
});
const list = (items: ReturnType<typeof item>[], counts: Record<string, number>) => ({
  total: items.length,
  topics: Object.entries(counts).map(([topic, count]) => ({ topic, count })),
  humors: items,
});
const detail = (id: number) => ({ id, title: `t${id}`, images: [] });

const base = (): Record<string, Reply[]> => ({
  [`${P}?lang=ko`]: [{ status: 200, data: list([item(1, ['WORK']), item(2, ['KOREA', 'WORK'])], { WORK: 2, KOREA: 1 }) }],
  [`${P}?lang=en`]: [{ status: 200, data: list([item(1, ['WORK'])], { WORK: 1, KOREA: 0 }) }],
  [`${P}/sitemap`]: [{ status: 200, data: [
    { id: 1, update_date: '2026-12-01T10:00:00', en: true },
    { id: 2, update_date: '2026-12-02T10:00:00', en: false },
    { id: 'x', update_date: '' },
  ] }],
  [`${P}/1?lang=ko`]: [{ status: 200, data: detail(1) }],
  [`${P}/2?lang=ko`]: [{ status: 200, data: detail(2) }],
  [`${P}/1?lang=en`]: [{ status: 200, data: detail(1) }],
});

// 주소마다 차례로 돌려줄 답. 마지막 답은 계속 쓴다
const api = (table: Record<string, Reply[]>) => {
  const calls: string[] = [];
  const fetchJson = async (p: string): Promise<Reply> => {
    calls.push(p);
    const replies = table[p];
    if (!replies) return { status: 404 };
    return replies.length > 1 ? (replies.shift() as Reply) : replies[0];
  };
  return { fetchJson, calls, wait: async () => undefined };
};

describe('빌드 데이터 받기', () => {
  it('두 언어의 목록 · 한 건 · sitemap 을 받는다', async () => {
    const data = await collectHumorData(api(base()));
    expect(data.lists.ko.humors.map((h: { id: number }) => h.id)).toEqual([1, 2]);
    expect(data.details.ko.map((d: { id: number }) => d.id)).toEqual([1, 2]);
    expect(data.details.en.map((d: { id: number }) => d.id)).toEqual([1]);
    expect(data.sitemap).toEqual([
      { id: 1, update_date: '2026-12-01T10:00:00' },
      { id: 2, update_date: '2026-12-02T10:00:00' },
    ]);
  });

  it('한 건이 404 면 그 유머를 목록에서 빼고 주제 건수도 줄인다', async () => {
    const table = base();
    table[`${P}/2?lang=ko`] = [{ status: 404 }];
    const fake = api(table);
    const data = await collectHumorData(fake);
    expect(data.lists.ko.humors.map((h: { id: number }) => h.id)).toEqual([1]);
    expect(data.lists.ko.total).toBe(1);
    expect(data.lists.ko.topics).toEqual([{ topic: 'WORK', count: 1 }, { topic: 'KOREA', count: 0 }]);
    expect(fake.calls.filter((c) => c === `${P}/2?lang=ko`)).toHaveLength(1);
  });

  it('일시 오류는 세 번까지 다시 받는다', async () => {
    const table = base();
    table[`${P}?lang=ko`] = [{ status: 500 }, { status: 502 }, table[`${P}?lang=ko`][0]];
    const fake = api(table);
    await collectHumorData(fake);
    expect(fake.calls.filter((c) => c === `${P}?lang=ko`)).toHaveLength(3);
  });

  it('세 번 다 실패하면 던진다 — 빌드가 실패해 이전 배포가 남는다', async () => {
    const table = base();
    table[`${P}/1?lang=en`] = [{ status: 500 }];
    const fake = api(table);
    await expect(collectHumorData(fake)).rejects.toThrow('/front/v2/dev-humors/1?lang=en');
    expect(fake.calls.filter((c) => c === `${P}/1?lang=en`)).toHaveLength(3);
  });

  it('목록이 비면 던진다 — 빈 사이트를 배포하지 않는다', async () => {
    const table = base();
    table[`${P}?lang=en`] = [{ status: 200, data: list([], {}) }];
    await expect(collectHumorData(api(table))).rejects.toThrow('비었습니다: en');
  });

  it('404 로 다 빠져 남은 유머가 없어도 던진다', async () => {
    const table = base();
    table[`${P}/1?lang=en`] = [{ status: 404 }];
    await expect(collectHumorData(api(table))).rejects.toThrow('비었습니다: en');
  });

  // 두 언어에 유머 1~5 가 있고, 적은 번호의 상세만 404 인 답
  const withMissing = (missing: { ko: number[]; en: number[] }) => {
    const table = base();
    const ids = [1, 2, 3, 4, 5];
    (['ko', 'en'] as const).forEach((lang) => {
      table[`${P}?lang=${lang}`] = [{ status: 200, data: list(ids.map((id) => item(id, ['WORK'])), { WORK: 5 }) }];
      ids.forEach((id) => {
        table[`${P}/${id}?lang=${lang}`] = [
          missing[lang].includes(id) ? { status: 404 } : { status: 200, data: detail(id) },
        ];
      });
    });
    return api(table);
  };

  it('404 로 한 건을 빼면 뺀 id 를 결과에 싣는다', async () => {
    const data = await collectHumorData(withMissing({ ko: [2], en: [] }));
    expect(data.lists.ko.humors.map((h: { id: number }) => h.id)).toEqual([1, 3, 4, 5]);
    expect(data.dropped).toEqual({ ko: [2], en: [] });
  });

  it('한 언어에서 두 건까지는 빼고 진행한다', async () => {
    const data = await collectHumorData(withMissing({ ko: [2, 4], en: [] }));
    expect(data.lists.ko.humors.map((h: { id: number }) => h.id)).toEqual([1, 3, 5]);
    expect(data.lists.ko.total).toBe(3);
    expect(data.dropped).toEqual({ ko: [2, 4], en: [] });
  });

  it('한 언어에서 세 건이 404 면 던진다 — 상세만 잠깐 막힌 것일 수 있다', async () => {
    await expect(collectHumorData(withMissing({ ko: [], en: [2, 3, 5] }))).rejects.toThrow(
      /en.*3건.*2, 3, 5.*배포하지 않는다/
    );
  });

  it('뺀 수는 언어별로 센다', async () => {
    const data = await collectHumorData(withMissing({ ko: [1, 2], en: [3, 4] }));
    expect(data.dropped).toEqual({ ko: [1, 2], en: [3, 4] });
  });

  // 한국어 유머가 1~count 까지 있는 답
  const withMany = (count: number) => {
    const table = base();
    const ids = Array.from({ length: count }, (_, i) => i + 1);
    table[`${P}?lang=ko`] = [{ status: 200, data: list(ids.map((id) => item(id, ['WORK'])), { WORK: count }) }];
    ids.forEach((id) => { table[`${P}/${id}?lang=ko`] = [{ status: 200, data: detail(id) }]; });
    return table;
  };

  // 답을 붙잡아 두었다가 나중에 온 요청부터 돌려준다. peak 는 한때 기다리던 요청의 가장 큰 수
  const lastFirst = (table: Record<string, Reply[]>) => {
    const fake = api(table);
    const held: (() => void)[] = [];
    const seen = { peak: 0, answered: [] as string[] };
    const fetchJson = async (p: string): Promise<Reply> => {
      const turn = new Promise<void>((resolve) => { held.push(resolve); });
      seen.peak = Math.max(seen.peak, held.length);
      setTimeout(() => held.pop()?.(), 0);
      await turn;
      seen.answered.push(p);
      return fake.fetchJson(p);
    };
    return { ...fake, fetchJson, seen };
  };

  it('상세는 여럿을 함께 받되 다섯을 넘기지 않는다 — 운영 서버에 몰리지 않게', async () => {
    const fake = lastFirst(withMany(30));
    await collectHumorData(fake);
    expect(fake.seen.peak).toBeGreaterThan(1);
    expect(fake.seen.peak).toBeLessThanOrEqual(5);
  });

  it('답이 뒤섞여 와도 목록 순서대로 싣는다', async () => {
    const table = withMany(12);
    table[`${P}/2?lang=ko`] = [{ status: 404 }];
    table[`${P}/4?lang=ko`] = [{ status: 404 }];
    const fake = lastFirst(table);
    const data = await collectHumorData(fake);
    const { answered } = fake.seen;
    expect(answered.indexOf(`${P}/12?lang=ko`)).toBeLessThan(answered.indexOf(`${P}/1?lang=ko`));
    const left = [1, 3, 5, 6, 7, 8, 9, 10, 11, 12];
    expect(data.details.ko.map((d: { id: number }) => d.id)).toEqual(left);
    expect(data.lists.ko.humors.map((h: { id: number }) => h.id)).toEqual(left);
    expect(data.lists.ko.topics).toEqual([{ topic: 'WORK', count: 10 }]);
    expect(data.dropped.ko).toEqual([2, 4]);
  });

  it('함께 받는 상세도 일시 오류면 그 한 건만 세 번까지 다시 받는다', async () => {
    const table = withMany(12);
    table[`${P}/3?lang=ko`] = [{ status: 500 }, { status: 502 }, { status: 200, data: detail(3) }];
    const fake = lastFirst(table);
    const data = await collectHumorData(fake);
    expect(data.details.ko.map((d: { id: number }) => d.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(fake.calls.filter((c) => c === `${P}/3?lang=ko`)).toHaveLength(3);
    expect(fake.calls.filter((c) => c === `${P}/4?lang=ko`)).toHaveLength(1);
  });

  it.each([
    ['세 번 다 실패', { status: 500 }],
    ['다른 유머가 옴', { status: 200, data: detail(1) }],
  ])('상세 한 건이 %s 면 던지고, 남은 상세는 더 요청하지 않는다', async (_, reply) => {
    const table = withMany(40);
    table[`${P}/2?lang=ko`] = [reply];
    const fake = api(table);
    await expect(collectHumorData(fake)).rejects.toThrow(`${P}/2?lang=ko`);
    await new Promise((resolve) => { setTimeout(resolve, 20); });
    expect(fake.calls).not.toContain(`${P}/40?lang=ko`);
    expect(fake.calls).not.toContain(`${P}?lang=en`);
  });

  it('뺀 유머를 한 줄로 적고, 없으면 적지 않는다', () => {
    expect(droppedLine({ ko: [12, 15], en: [7] })).toBe('뺀 유머(상세 404): ko 12, 15 · en 7');
    expect(droppedLine({ ko: [], en: [7] })).toBe('뺀 유머(상세 404): en 7');
    expect(droppedLine({ ko: [], en: [] })).toBeNull();
  });

  it.each([[{ message: 'error' }], [null], [{ humors: {} }]])(
    '목록 응답에 humors 배열이 없으면 주소를 알리고 던진다: %j',
    async (data) => {
      const table = base();
      table[`${P}?lang=ko`] = [{ status: 200, data }];
      await expect(collectHumorData(api(table))).rejects.toThrow(`${P}?lang=ko`);
    }
  );

  it.each([[{ message: 'error' }], [null], ['error'], [detail(1)]])(
    '상세의 id 가 요청한 유머와 다르면 주소를 알리고 던진다: %j',
    async (data) => {
      const table = base();
      table[`${P}/2?lang=ko`] = [{ status: 200, data }];
      await expect(collectHumorData(api(table))).rejects.toThrow(`${P}/2?lang=ko`);
    }
  );

  it('파일로 적고 예전 파일은 지운다', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'humor-data-'));
    const stale = path.join(root, 'public/data/humor/ko/999.json');
    fs.mkdirSync(path.dirname(stale), { recursive: true });
    fs.writeFileSync(stale, '{}');
    writeHumorData(await collectHumorData(api(base())), root);
    const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
    expect(read('public/data/humor/ko/list.json').total).toBe(2);
    expect(read('public/data/humor/ko/2.json').id).toBe(2);
    expect(read('public/data/humor/en/1.json').id).toBe(1);
    expect(read('build-data/humor-sitemap.json')).toHaveLength(2);
    expect(fs.existsSync(stale)).toBe(false);
  });
});
