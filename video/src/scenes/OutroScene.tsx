import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { fadeIn, fadeUp, wipe } from '../anim';
import { Display, Rail } from '../components/primitives';
import { C, PAD } from '../theme';
import { mono } from '../fonts';

/**
 * Closing card: the one-line promise, the CTA and the build credits.
 */
export function OutroScene() {
  const frame = useCurrentFrame();
  const rule = wipe(frame, 20, 24, 560);

  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Rail
        tone="dark"
        left="CrossDocQ"
        right={<span style={{ color: C.signal }}>#BUILTWITHSASVANT #CONTEST</span>}
        rightDim={false}
      />

      <div style={{ position: 'absolute', left: PAD, top: 330 }}>
        <Display size={112} color={C.paper} style={fadeUp(frame, 4, 16)}>
          ONE REQUEST.
        </Display>
        <Display size={112} color={C.paper} style={fadeUp(frame, 12, 16)}>
          THE WHOLE CORPUS.
        </Display>
        <div style={{ height: 8, width: rule, background: C.signal, marginTop: 34 }} />
      </div>

      <div
        style={{
          position: 'absolute',
          left: PAD,
          bottom: 44,
          background: C.signal,
          color: C.ink,
          fontFamily: mono,
          fontWeight: 600,
          fontSize: 19,
          letterSpacing: '0.12em',
          padding: '16px 22px',
          ...fadeIn(frame, 26, 12),
        }}
      >
        REPO + DEMO IN THE POST
      </div>

      <div
        style={{
          position: 'absolute',
          right: PAD,
          bottom: 54,
          fontFamily: mono,
          fontSize: 15,
          letterSpacing: '0.14em',
          color: C.paper,
          opacity: 0.4,
        }}
      >
        MADE WITH WAKU + SUBQ SAVANT
      </div>
    </AbsoluteFill>
  );
}
