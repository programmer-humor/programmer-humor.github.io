import { HumorLang } from 'model/humor';

// 화면 글자(시안 ph-base.js 의 PH.count · DH.fmtDate · detail 의 info__when)

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// '43장' | '43 posts'
export const humorCountLabel = (lang: HumorLang, n: number): string =>
  lang === 'ko' ? `${n}장` : `${n} ${n === 1 ? 'post' : 'posts'}`;

// '2026-12-10' → '12월 10일' | 'Dec 10'. 읽을 수 없으면 null
export const humorDateLabel = (
  lang: HumorLang,
  date: string
): string | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date || '');
  if (!m) return null;
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return lang === 'ko' ? `${month}월 ${day}일` : `${MONTHS[month - 1]} ${day}`;
};

// 크게 보기 제목 아래: '12월 10일에 올라옴 · 이미지 3장' | 'Added Dec 10 · 3 images'
export const humorAddedLabel = (
  lang: HumorLang,
  date: string,
  imageCount: number
): string => {
  const parts: string[] = [];
  const d = humorDateLabel(lang, date);
  if (d) parts.push(lang === 'ko' ? `${d}에 올라옴` : `Added ${d}`);
  if (imageCount > 1) {
    parts.push(
      lang === 'ko' ? `이미지 ${imageCount}장` : `${imageCount} images`
    );
  }
  return parts.join(' · ');
};
