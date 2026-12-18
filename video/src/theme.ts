/** Design tokens shared by every scene, sampled from the original demo video. */
export const C = {
  paper: "#F1E9DC",
  ink: "#101111",
  signal: "#FCC644",
  alert: "#E23824",
  blue: "#265EA9",
  brown: "#5A2622",
  muted: "#5F5A4E",
  faint: "#A99F8D",
} as const;

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const DURATION = 900;

/** Horizontal safe margin used by the editorial grid. */
export const PAD = 96;

/** Scene boundaries in absolute frames. */
export const SCENES = {
  title: { from: 0, duration: 100 },
  thesis: { from: 100, duration: 100 },
  mechanism: { from: 200, duration: 170 },
  evidence: { from: 370, duration: 270 },
  numbers: { from: 640, duration: 140 },
  outro: { from: 780, duration: 120 },
} as const;
