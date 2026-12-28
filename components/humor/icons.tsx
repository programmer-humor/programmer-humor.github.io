// 시안(ph-base.js 의 PH.ICON · m06-one.html 의 ZOOM)의 아이콘 그대로

type IconProps = { className?: string };

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
};

export const RandomIcon = ({ className }: IconProps) => (
  <svg {...base} className={className} strokeWidth={2.2}>
    <path d="M3 7h3.5c1.6 0 3 .8 3.9 2.1l3.2 5.8A4.6 4.6 0 0 0 17.5 17H21M3 17h3.5c1.3 0 2.5-.5 3.3-1.4M14 8.6c.9-1 2.1-1.6 3.5-1.6H21M18 4l3 3-3 3M18 14l3 3-3 3" />
  </svg>
);

export const LinkIcon = ({ className }: IconProps) => (
  <svg {...base} className={className} strokeWidth={2.2}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </svg>
);

// label 을 주면 읽히는 그림(전체 목록의 "봤어요" 체크)
export const CheckIcon = ({
  className,
  label,
}: IconProps & { label?: string }) => (
  <svg
    {...base}
    className={className}
    strokeWidth={label ? 3 : 2.6}
    {...(label
      ? { role: 'img', 'aria-label': label, 'aria-hidden': undefined }
      : {})}
  >
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

export const LeftIcon = ({ className }: IconProps) => (
  <svg {...base} className={className} width={16} height={16} strokeWidth={2.4}>
    <path d="m15 5-7 7 7 7" />
  </svg>
);

export const RightIcon = ({ className }: IconProps) => (
  <svg {...base} className={className} width={16} height={16} strokeWidth={2.4}>
    <path d="m9 5 7 7-7 7" />
  </svg>
);

export const ZoomIcon = ({ className }: IconProps) => (
  <svg {...base} className={className} strokeWidth={2.4}>
    <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />
  </svg>
);

export const StackIcon = ({ className }: IconProps) => (
  <svg {...base} className={className} strokeWidth={2.4}>
    <rect x="3" y="7" width="14" height="14" rx="2.5" />
    <path d="M8 3h11a2 2 0 0 1 2 2v11" />
  </svg>
);
