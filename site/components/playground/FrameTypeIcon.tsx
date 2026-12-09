import type { FrameMode } from "@/lib/playground/types";

const paths: Record<FrameMode, string> = {
  text: "M3.5 4.5h9M8 4.5v7M6 11.5h4",
  svg: "M2.5 3h11v10h-11zM2.5 10l3-3 3 3 1.5-1.5 3.5 3.5M10.5 5.5h.01",
  composed: "M2.5 2.5h11V10h-11zM2.5 8l3-2.5 2.5 2L10 6l3.5 2.5M2.5 12h11M2.5 14h7",
};

export function FrameTypeIcon({ mode }: { mode: FrameMode }) {
  return (
    <svg className="pg-frame-icon" width="14" height="14" viewBox="0 0 16 16"
      fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true">
      <path d={paths[mode]} />
    </svg>
  );
}
