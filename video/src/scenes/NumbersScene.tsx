import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fadeUp } from '../anim';
import { Display, Rail } from '../components/primitives';
import { C, PAD } from '../theme';
import { mono } from '../fonts';

const STATS = [
  { value: '580K', color: C.signal, rule: C.signal, label: 'Tokens', note: 'in one request' },
  { value: '40/40', color: C.paper, rule: 'rgba(241,233,220,0.35)', label: 'Citations', note: 'verified against the source' },
];

/**
 * Chapter 03 numbers: real figures from the runs, never illustrative placeholders.
 */
export function NumbersScene() {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Rail tone="dark" left="THE RUN, IN NUMBERS" right="REAL DATA · NOT ILLUSTRATIVE" />

      <div style={{ position: 'absolute', left: PAD, right: PAD, top: 300, display: 'flex', gap: 64 }}>
        {STATS.map((stat, i) => (
          <div key={stat.label} style={{ width: 800, ...fadeUp(frame, 2 + i * 6, 14, 26) }}>
            <Display size={200} color={stat.color}>
              {stat.value}
            </Display>
            <div style={{ height: 4, background: stat.rule, marginTop: 34 }} />
            <div
              style={{
                marginTop: 22,
                fontFamily: mono,
                fontSize: 20,
                fontWeight: 500,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: C.paper,
              }}
            >
              {stat.label}
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: mono,
                fontSize: 16,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: C.paper,
                opacity: 0.52,
              }}
            >
              {stat.note}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
}
