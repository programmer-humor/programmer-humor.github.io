import { getHumorJson, humorDetailPath, humorListPath, humorLolUrl, sendHumorLol } from 'lib/api/humor';

const fetchMock = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  (global as unknown as { fetch: unknown }).fetch = fetchMock;
});

describe('유머 데이터 받기', () => {
  it('목록 · 한 건은 같은 출처의 정적 파일', () => {
    expect(humorListPath('ko')).toBe('/data/humor/ko/list.json');
    expect(humorDetailPath(12, 'en')).toBe('/data/humor/en/12.json');
    expect(humorLolUrl(7)).toBe('https://real-brave-people.p-e.kr/front/v2/dev-humors/7/lol');
  });

  it('200 이면 본문을 돌려주고, 아니면 던진다(SWR 이 오류로 받는다)', async () => {
    fetchMock.mockResolvedValueOnce({ status: 200, json: async () => ({ id: 12 }) });
    await expect(getHumorJson('/data/humor/ko/12.json')).resolves.toEqual({ id: 12 });
    fetchMock.mockResolvedValueOnce({ status: 404, json: async () => ({}) });
    await expect(getHumorJson('/data/humor/ko/999.json')).rejects.toMatchObject({ status: 404 });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/data/humor/ko/12.json',
      '/data/humor/ko/999.json',
    ]);
  });

  it('웃겼어요는 POST, 취소는 DELETE', async () => {
    fetchMock.mockResolvedValue({ status: 200 });
    await sendHumorLol(7, true);
    await sendHumorLol(7, false);
    expect(fetchMock.mock.calls.map(([url, init]) => [url, init.method])).toEqual([
      [humorLolUrl(7), 'POST'],
      [humorLolUrl(7), 'DELETE'],
    ]);
  });

  it('웃겼어요가 막히거나 닿지 못해도 던지지 않는다(CORS 가 열리기 전)', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(sendHumorLol(7, true)).resolves.toBeUndefined();
  });
});
