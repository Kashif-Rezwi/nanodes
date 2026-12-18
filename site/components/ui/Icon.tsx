import type { ReactNode } from "react";

export type IconName =
  | "arrow-right"
  | "chevron-down"
  | "chevron-right"
  | "previous"
  | "next"
  | "play"
  | "pause"
  | "plus"
  | "close"
  | "undo"
  | "redo"
  | "reset"
  | "copy"
  | "download"
  | "check"
  | "grid"
  | "mode-text"
  | "mode-svg"
  | "mode-composed";

const iconShapes: Record<IconName, ReactNode> = {
  "arrow-right": <path d="M3.5 8h9m-3.5-3.5L12.5 8 9 11.5" />,
  "chevron-down": <path d="m4 6 4 4 4-4" />,
  "chevron-right": <path d="m6 4 4 4-4 4" />,
  previous: <path d="m10 4-4 4 4 4" />,
  next: <path d="m6 4 4 4-4 4" />,
  play: <path d="M5.5 4.25 11.75 8 5.5 11.75Z" />,
  pause: <path d="M6 4.5v7m4-7v7" />,
  plus: <path d="M8 4v8M4 8h8" />,
  close: <path d="m4 4 8 8M12 4l-8 8" />,
  undo: <path d="M3.5 6.5h6a3.25 3.25 0 1 1 0 6.5H6M5.75 4.25 3.5 6.5l2.25 2.25" />,
  redo: <path d="M12.5 6.5h-6a3.25 3.25 0 1 0 0 6.5H10M10.25 4.25 12.5 6.5l-2.25 2.25" />,
  reset: <path d="M3.5 6.5h6a3.25 3.25 0 1 1 0 6.5H6M5.75 4.25 3.5 6.5l2.25 2.25" />,
  download: <path d="M8 2v8m-3.25-3.25L8 10l3.25-3.25M2.5 10.5V13a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2.5" />,
  copy: (
    <>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10 3.25V2.5H2.5V10h.75" />
    </>
  ),
  check: <path d="m3.5 8.25 3 3 6-6.5" />,
  grid: (
    <>
      <rect x="2" y="2" width="5" height="5" rx="1" />
      <rect x="9" y="2" width="5" height="5" rx="1" />
      <rect x="2" y="9" width="5" height="5" rx="1" />
      <rect x="9" y="9" width="5" height="5" rx="1" />
    </>
  ),
  "mode-text": <path d="M3.5 4.5h9M8 4.5v7M6 11.5h4" />,
  "mode-svg": <path d="M2.5 3h11v10h-11zM2.5 10l3-3 3 3 1.5-1.5 3.5 3.5M10.5 5.5h.01" />,
  "mode-composed": <path d="M2.5 2.5h11V10h-11zM2.5 8l3-2.5 2.5 2L10 6l3.5 2.5M2.5 12h11M2.5 14h7" />,
};

export function Icon({
  name,
  size = 16,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className ? `ui-icon ${className}` : "ui-icon"}
      data-icon={name}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconShapes[name]}
    </svg>
  );
}
