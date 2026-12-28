// 이미지 틀 판정(설계 10.1 "이미지 틀"). 시안 m06-one.html 의 값 그대로.

// 가로가 이보다 작은 이미지는 늘리지 않고 작게 둔 채 가운데에(점 무늬 바탕)
export const SMALL_IMAGE_WIDTH = 360;
// 세로가 가로의 이 배를 넘으면 긴 이미지: 글자가 읽히는 폭으로 두고 아래를 접는다
export const TALL_IMAGE_RATIO = 1.45;
export const TALL_IMAGE_MAX_WIDTH = 560;

export interface StageKind {
  small: boolean;
  tall: boolean;
  /** 이미지에 줄 max-width(px). 틀 폭(100%)과 함께 작은 쪽이 먹는다 */
  maxWidth: number;
}

export const stageKind = (image: {
  width: number;
  height: number;
}): StageKind => {
  const w = Math.max(1, image.width);
  const h = Math.max(1, image.height);
  const tall = h / w > TALL_IMAGE_RATIO;
  return {
    small: w < SMALL_IMAGE_WIDTH,
    tall,
    maxWidth: tall ? Math.min(w, TALL_IMAGE_MAX_WIDTH) : Math.round(w * 1.5),
  };
};

// 이미지가 틀의 가로나 세로에 닿았나(닿으면 둥근 모서리 · 그림자를 벗긴다). 1px 은 반올림 차이
export const touchesFrame = (
  image: { width: number; height: number },
  frame: { width: number; height: number }
): boolean =>
  image.width >= frame.width - 1 || image.height >= frame.height - 1;

// 이미지의 alt: 제목, 여러 장이면 "제목 (2/3)"(설계 15.6)
export const imageAlt = (title: string, index: number, count: number): string =>
  count > 1 ? `${title} (${index + 1}/${count})` : title;
