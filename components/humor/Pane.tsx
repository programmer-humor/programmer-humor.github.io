import React, { useCallback, useEffect, useRef, useState } from 'react';
import classNames from 'classnames/bind';

import Link from 'next/link';

import { LeftIcon, LinkIcon, RightIcon } from 'components/humor/icons';
import { pickText } from 'lib/utils/humor/lang';
import { humorTopicInfo, humorTopicName } from 'lib/utils/humor/topics';
import { ResumeNote } from 'lib/utils/humor/queue';
import { HumorLang, HumorTopic } from 'model/humor';

import shared from './HumorShared.module.scss';
import style from './HumorViewer.module.scss';

const cx = classNames.bind(style);
const sx = classNames.bind(shared);

// 오른쪽 글 칸(설계 10.1 "글 칸"): 다시 왔을 때 안내 → 제목 → 설명(길면 접음) → 주제 → 출처,
// 아래 끝에 붙박은 단추 줄(웃겼어요 · 링크 복사 / 이전 · 아무거나 · 다음)

export const lolLabel = (lang: HumorLang, on: boolean): string =>
  on
    ? pickText(lang, 'ㅋㅋㅋㅋㅋ', 'LOL’d')
    : pickText(lang, 'ㅋㅋ 웃겼어요', 'lol, that’s good');

interface PaneProps {
  lang: HumorLang;
  title: string;
  description: string;
  topics: HumorTopic[];
  source: string | null;
  resume: ResumeNote;
  firstHref: string;
  prevHref: string | null;
  /** 맨 끝 장이면 null — 그 자리는 "처음으로"(firstHref) */
  nextHref: string | null;
  topicHref: (slug: string) => string;
  shallow: boolean;
  lolOn: boolean;
  onLol: () => void;
  onCopy: () => void;
  onRandom: () => void;
}

const DESC_MIN_LINES = 3;
const DESC_MOBILE_LINES = 8;

const Pane = ({
  lang,
  title,
  description,
  topics,
  source,
  resume,
  firstHref,
  prevHref,
  nextHref,
  topicHref,
  shallow,
  lolOn,
  onLol,
  onCopy,
  onRandom,
}: PaneProps) => {
  const paneRef = useRef<HTMLElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const [clamp, setClamp] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const expandedRef = useRef(expanded);
  expandedRef.current = expanded;

  // 유머가 바뀌면 접힘을 처음으로
  useEffect(() => {
    setExpanded(false);
  }, [title, description]);

  // 설명이 길 때: PC 는 글 칸이 이미지 틀보다 길어지는 만큼(단추가 밀려나는 만큼) 줄을 접고, 휴대폰은 8줄까지.
  // 적어도 3줄은 보인다(시안 fitDesc 그대로). 재는 동안 접힘 · "더 보기"를 풀었다가 결과대로 되돌린다
  const fit = useCallback(() => {
    const pane = paneRef.current;
    const desc = descRef.current;
    if (!pane || !desc) {
      setClamp(null);
      return;
    }
    const clampClass = cx('is-clamped');
    const more = moreRef.current;
    desc.style.webkitLineClamp = '';
    desc.classList.remove(clampClass);
    if (more) more.hidden = true;
    const lineHeight = parseFloat(getComputedStyle(desc).lineHeight);
    const lines = lineHeight ? Math.round(desc.scrollHeight / lineHeight) : 0;
    let keep = lines;
    if (window.matchMedia('(max-width: 860px)').matches) {
      keep = Math.min(lines, DESC_MOBILE_LINES);
    } else {
      const frame = parseFloat(getComputedStyle(pane).minHeight) || 0;
      const over = frame ? pane.offsetHeight - frame : 0;
      if (over > 1) keep = lines - Math.ceil((over + 32) / lineHeight);
    }
    keep = Math.max(keep, DESC_MIN_LINES);
    const next = keep < lines ? keep : null;
    if (more) more.hidden = false;
    if (next !== null && !expandedRef.current) {
      desc.classList.add(clampClass);
      desc.style.webkitLineClamp = String(next);
    }
    setClamp(next);
  }, []);

  useEffect(() => {
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [fit, title, description, resume?.kind, topics.length, source]);

  const clamped = clamp !== null && !expanded;

  return (
    <aside ref={paneRef} className={cx('pane')}>
      {resume?.kind === 'resume' && (
        <div className={cx('resume')}>
          <span>
            {pickText(
              lang,
              `지난번 ${resume.count}번째까지 봤어요`,
              `You got to no. ${resume.count} last time`
            )}
          </span>
          <Link href={firstHref} shallow={shallow}>
            {pickText(lang, '처음부터', 'Start over')}
          </Link>
        </div>
      )}
      {resume?.kind === 'done' && (
        <div className={cx('resume')}>
          <span>
            {pickText(
              lang,
              '여기는 다 봤어요. 처음부터 다시 갑니다',
              'You’ve seen all of these. Starting over'
            )}
          </span>
        </div>
      )}
      <h1>{title}</h1>
      {description && (
        <p
          ref={descRef}
          className={cx('pane__desc', { 'is-clamped': clamped })}
          style={clamped ? { WebkitLineClamp: clamp ?? undefined } : undefined}
        >
          {description}
        </p>
      )}
      {clamp !== null && (
        <button
          ref={moreRef}
          type="button"
          className={cx('pane__more')}
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded
            ? pickText(lang, '접기', 'Show less')
            : pickText(lang, '더 보기', 'Read more')}
        </button>
      )}
      {topics.length > 0 && (
        <div className={`${sx('chips')} ${cx('chips')}`}>
          {topics.map((topic) => {
            const info = humorTopicInfo(topic);
            if (!info) return null;
            return (
              <Link
                key={topic}
                href={topicHref(info.slug)}
                shallow={shallow}
                className={sx('chip')}
              >
                #{humorTopicName(topic, lang)}
              </Link>
            );
          })}
        </div>
      )}
      {source && (
        <div className={cx('pane__src')}>
          {pickText(lang, '출처', 'Source')} · {source}
        </div>
      )}
      <div className={cx('pane__bottom')}>
        <div className={cx('pane__acts')}>
          <button
            type="button"
            className={sx('act', 'act--lol', 'act--compact')}
            aria-pressed={lolOn}
            onClick={onLol}
          >
            {lolLabel(lang, lolOn)}
          </button>
          <button
            type="button"
            className={sx('act', 'act--share', 'act--compact')}
            onClick={onCopy}
          >
            <LinkIcon />
            {pickText(lang, '링크 복사', 'Copy link')}
          </button>
        </div>
        <nav
          className={sx('nav', 'nav--viewer')}
          aria-label={pickText(lang, '유머 넘기기', 'Browse')}
        >
          {prevHref ? (
            <Link href={prevHref} shallow={shallow} rel="prev">
              <LeftIcon />
              {pickText(lang, '이전', 'Prev')}
            </Link>
          ) : (
            <span className={sx('off')} aria-disabled="true">
              <LeftIcon />
              {pickText(lang, '이전', 'Prev')}
            </span>
          )}
          <button type="button" onClick={onRandom}>
            {pickText(lang, '아무거나', 'Random')}
          </button>
          {nextHref ? (
            <Link
              href={nextHref}
              shallow={shallow}
              rel="next"
              className={sx('next')}
            >
              {pickText(lang, '다음', 'Next')}
              <RightIcon />
            </Link>
          ) : (
            <Link href={firstHref} shallow={shallow} className={sx('next')}>
              {pickText(lang, '처음으로', 'Start over')}
              <RightIcon />
            </Link>
          )}
        </nav>
      </div>
    </aside>
  );
};

export default Pane;
