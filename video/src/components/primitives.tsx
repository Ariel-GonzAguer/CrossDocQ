import type { CSSProperties, ReactNode } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { fadeIn } from "../anim";
import { C, PAD } from "../theme";
import { display, mono, sans } from "../fonts";

type Tone = "dark" | "light";

const toneColor: Record<Tone, string> = { dark: C.paper, light: C.ink };

/**
 * Top editorial rail: micro label on the left, chapter or metric on the right.
 *
 * @example
 * <Rail left="CONTEXTMAXXING · DOCUMENT INTELLIGENCE" right={<em>01 / 03</em>} tone="dark" />
 */
export function Rail({
  left,
  right,
  tone = "light",
  enterAt = 2,
  rightDim = true,
}: {
  left: ReactNode;
  right?: ReactNode;
  tone?: Tone;
  enterAt?: number;
  rightDim?: boolean;
}) {
  const frame = useCurrentFrame();
  const style: CSSProperties = {
    position: "absolute",
    top: 62,
    left: PAD,
    right: PAD,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    fontFamily: mono,
    fontSize: 20,
    fontWeight: 500,
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    color: toneColor[tone],
    ...fadeIn(frame, enterAt, 12),
  };
  return (
    <div style={style}>
      <span>{left}</span>
      {right ? <span style={{ opacity: rightDim ? 0.55 : 1 }}>{right}</span> : null}
    </div>
  );
}

/** Bottom chrome line: quiet mono footnotes on both corners. */
export function Chrome({
  left,
  right,
  tone = "light",
}: {
  left: ReactNode;
  right: ReactNode;
  tone?: Tone;
}) {
  return (
    <div
      style={{
        position: "absolute",
        bottom: 46,
        left: PAD,
        right: PAD,
        display: "flex",
        justifyContent: "space-between",
        fontFamily: mono,
        fontSize: 17,
        letterSpacing: "0.16em",
        textTransform: "uppercase",
        color: toneColor[tone],
        opacity: 0.38,
      }}
    >
      <span>{left}</span>
      <span>{right}</span>
    </div>
  );
}

/** A highlighted word inside a caption or headline. */
export function H({ children, color = C.signal }: { children: ReactNode; color?: string }) {
  return <span style={{ color }}>{children}</span>;
}

/**
 * Lower-third caption, driven by a Sequence so it owns its own timing.
 * Fades in and out against the sequence edges.
 */
export function Caption({ children }: { children: ReactNode }) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const enter = interpolate(frame, [0, 6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const exit = interpolate(frame, [durationInFrames - 6, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const lift = interpolate(frame, [0, 8], [10, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 40,
        display: "flex",
        justifyContent: "center",
        opacity: Math.min(enter, exit),
        transform: `translateY(${lift}px)`,
      }}
    >
      <div
        style={{
          background: C.ink,
          color: C.paper,
          fontFamily: sans,
          fontWeight: 700,
          fontSize: 31,
          letterSpacing: "-0.01em",
          lineHeight: 1.2,
          padding: "15px 28px 17px",
          whiteSpace: "nowrap",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Flat editorial rule. */
export function Rule({
  width,
  color = C.signal,
  thickness = 8,
  style,
}: {
  width: number | string;
  color?: string;
  thickness?: number;
  style?: CSSProperties;
}) {
  return <div style={{ width, height: thickness, background: color, ...style }} />;
}

/** Mono micro label, uppercase. */
export function Label({
  children,
  color = C.muted,
  size = 18,
  style,
}: {
  children: ReactNode;
  color?: string;
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        fontFamily: mono,
        fontSize: size,
        fontWeight: 500,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
        color,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Display headline set in the ultra-heavy grotesque. */
export function Display({
  children,
  size,
  color = C.ink,
  style,
}: {
  children: ReactNode;
  size: number;
  color?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        fontFamily: display,
        fontSize: size,
        lineHeight: 0.94,
        letterSpacing: "-0.02em",
        color,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
