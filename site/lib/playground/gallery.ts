import type { Settings, StarterId } from "./types";

export interface GalleryExample {
  id: StarterId;
  title: string;
  description: string;
  note: string;
  settings: Partial<Settings>;
}

export const galleryExamples: readonly GalleryExample[] = [
  {
    id: "stack",
    title: "Portfolio hero",
    description: "Bring your tech stack into your introduction. This live glyph cycles through TypeScript, JavaScript, React, Node.js, and MongoDB.",
    note: "Hover to hold a frame, or select the glyph to see the next one.",
    settings: { transition: "shimmer", autoplay: true, loop: true },
  },
  {
    id: "saturn",
    title: "GitHub README banner",
    description: "Give your repository a header that fits the project. Here, a single image of Saturn becomes a glyph banner.",
    note: "Download the banner as a PNG and add it at the top of your README.",
    settings: { autoplay: false, loop: false, advanceOnClick: false, transition: "none" },
  },
];
