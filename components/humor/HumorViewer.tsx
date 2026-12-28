import React from 'react';
import classNames from 'classnames/bind';

import IndexList from 'components/humor/IndexList';
import Pane from 'components/humor/Pane';
import Queue from 'components/humor/Queue';
import Stage from 'components/humor/Stage';
import TopicNav from 'components/humor/TopicNav';
import { pickText } from 'lib/utils/humor/lang';
import { humorTopicName } from 'lib/utils/humor/topics';
import { HumorViewerModel } from 'lib/utils/humor/view';
import {
  HumorImage,
  HumorLang,
  HumorTopic,
  HumorTopicCount,
} from 'model/humor';

import shared from './HumorShared.module.scss';
import style from './HumorViewer.module.scss';

const cx = classNames.bind(style);
const sx = classNames.bind(shared);

// 넘겨 보기(설계 10.1, 시안 m06-one.html): 왼쪽 주제 / 가운데 지금 한 장 / 오른쪽 글과 이전 · 아무거나 · 다음 /
// 아래 대기 줄 / 그 아래 전체 목록. 무엇을 그릴지(model)는 쓰는 쪽이 정한다 — 서버는 그날 순서로, 브라우저는 본 기록으로

export interface HumorViewContent {
  id: number;
  title: string;
  description: string;
  topics: HumorTopic[];
  source: string | null;
  images: HumorImage[];
}

interface HumorViewerProps {
  lang: HumorLang;
  total: number;
  topics: HumorTopicCount[];
  scope: HumorTopic | null;
  model: HumorViewerModel;
  content: HumorViewContent;
  loading: boolean;
  hrefFor: (id: number) => string;
  topicHref: (slug: string) => string;
  zoomHref: string;
  shallow: boolean;
  lolOn: boolean;
  onLol: () => void;
  onCopy: () => void;
  onRandom: () => void;
  onIndexPage: (page: number) => void;
}

const HumorViewer = ({
  lang,
  total,
  topics,
  scope,
  model,
  content,
  loading,
  hrefFor,
  topicHref,
  zoomHref,
  shallow,
  lolOn,
  onLol,
  onCopy,
  onRandom,
  onIndexPage,
}: HumorViewerProps) => {
  const scopeName = scope
    ? humorTopicName(scope, lang)
    : pickText(lang, '오늘의 순서', 'Today’s order');

  return (
    <div className={`${sx('container')} ${cx('shell')}`}>
      <TopicNav
        lang={lang}
        total={total}
        topics={topics}
        active={scope}
        shallow={shallow}
      />
      <div className={cx('shell__main')}>
        <div className={cx('viewer')}>
          <Stage
            key={content.id}
            lang={lang}
            title={content.title}
            images={content.images}
            zoomHref={zoomHref}
            shallow={shallow}
            loading={loading}
          />
          <Pane
            lang={lang}
            title={content.title}
            description={content.description}
            topics={content.topics}
            source={content.source}
            resume={model.resume}
            firstHref={hrefFor(model.firstId)}
            prevHref={model.prevId ? hrefFor(model.prevId) : null}
            nextHref={model.nextId ? hrefFor(model.nextId) : null}
            topicHref={topicHref}
            shallow={shallow}
            lolOn={lolOn}
            onLol={onLol}
            onCopy={onCopy}
            onRandom={onRandom}
          />
        </div>
        <Queue
          lang={lang}
          scopeName={scopeName}
          pos={model.pos}
          total={model.total}
          strip={model.strip}
          hrefFor={hrefFor}
          shallow={shallow}
        />
        <IndexList
          lang={lang}
          heading={
            scope
              ? humorTopicName(scope, lang)
              : pickText(lang, '전체 목록', 'Everything')
          }
          total={model.total}
          currentPos={model.pos}
          index={model.index}
          hrefFor={hrefFor}
          shallow={shallow}
          onPage={onIndexPage}
        />
      </div>
    </div>
  );
};

export default HumorViewer;
