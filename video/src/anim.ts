import { Easing, interpolate } from "remotion";

const CLAMP = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/**
 * 0 to 1 progress between two frames, clamped and eased out.
 *
 * @example
 * const p = progress(frame, 10, 24);
 */
export function progress(frame: number, start: number, duration = 14): number {
  return interpolate(frame, [start, start + duration], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
}

/**
 * Fade plus a short upward slide, for text and cards entering a scene.
 *
 * @example
 * <div style={fadeUp(frame, 12)}>MECHANISM</div>
 */
export function fadeUp(
  frame: number,
  start: number,
  duration = 14,
  distance = 24,
): { opacity: number; transform: string } {
  const p = progress(frame, start, duration);
  return {
    opacity: p,
    transform: `translateY(${(1 - p) * distance}px)`,
  };
}

/**
 * Fade only, for rails and quiet chrome.
 *
 * @example
 * <div style={fadeIn(frame, 4)}>01 / 03</div>
 */
export function fadeIn(frame: number, start: number, duration = 12): { opacity: number } {
  return { opacity: progress(frame, start, duration) };
}

/**
 * Width of a rule that wipes in from the left.
 *
 * @example
 * <div style={{ width: wipe(frame, 18, 26, 480) }} />
 */
export function wipe(frame: number, start: number, duration: number, width: number): number {
  return progress(frame, start, duration) * width;
}
