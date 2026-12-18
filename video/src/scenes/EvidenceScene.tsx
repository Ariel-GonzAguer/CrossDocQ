import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { fadeUp } from '../anim';
import { Display, Label, Rail } from '../components/primitives';
import { C, PAD } from '../theme';
import { mono, sans } from '../fonts';

const FINDINGS = [
  {
    severity: 'HIGH',
    color: C.alert,
    title: 'Breach notification deadline: 72 hours vs 48 hours',
    meta: 'data-retention-policy.md :61 / incident-response-runbook.md :26',
  },
  {
    severity: 'MED',
    color: C.signal,
    title: 'Backup retention is stated as both 35 days and 90 days',
    meta: 'data-retention-policy.md :34 / :49',
  },
  {
    severity: 'MED',
    color: C.signal,
    title: 'Handbook references policy v4.1 while the corpus contains v4.2',
    meta: 'employee-handbook-excerpt.md :37 / data-retention-policy.md :3',
  },
];

/**
 * Chapter 03 evidence: the real UI, the verified badge and three real findings with citations.
 */
export function EvidenceScene() {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Rail left="EVIDENCE · REAL UI" right="CAPTURE 1440×900" />

      {/* Browser mock around the real capture */}
      <div
        style={{
          position: 'absolute',
          left: PAD,
          top: 200,
          width: 900,
          border: `3px solid ${C.ink}`,
          ...fadeUp(frame, 0, 14, 18),
        }}
      >
        <div
          style={{
            height: 46,
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            padding: '0 18px',
            borderBottom: `3px solid ${C.ink}`,
          }}
        >
          <span style={{ display: 'flex', gap: 8 }}>
            {[C.alert, C.signal, C.blue].map((color) => (
              <span key={color} style={{ width: 12, height: 12, borderRadius: '50%', background: color }} />
            ))}
          </span>
          <span style={{ fontFamily: mono, fontSize: 15, letterSpacing: '0.12em', color: C.ink }}>
            CROSSDOCQ · LOCALHOST:3000
          </span>
        </div>
        <Img src={staticFile('screenshot-report.png')} style={{ display: 'block', width: '100%' }} />
      </div>

      {/* Findings column */}
      <div style={{ position: 'absolute', left: 1072, top: 204, width: 752 }}>
        <Label size={19} style={fadeUp(frame, 4, 12)}>
          Real findings from the run
        </Label>

        <div
          style={{
            marginTop: 22,
            display: 'inline-block',
            background: C.alert,
            color: C.paper,
            padding: '16px 22px 18px',
            ...fadeUp(frame, 10, 14, 16),
          }}
        >
          <Display size={58} color={C.paper}>
            40/40
          </Display>
          <div
            style={{
              marginTop: 6,
              fontFamily: mono,
              fontSize: 12,
              letterSpacing: '0.14em',
              lineHeight: 1.6,
              textTransform: 'uppercase',
            }}
          >
            Citations verified
            <br />
            against the source
          </div>
        </div>

        <div style={{ marginTop: 40, display: 'flex', flexDirection: 'column' }}>
          {FINDINGS.map((finding, i) => (
            <div
              key={finding.title}
              style={{
                borderTop: `2px solid ${C.ink}`,
                padding: '14px 0 20px',
                ...fadeUp(frame, 18 + i * 8, 12, 14),
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  background: finding.color,
                  color: finding.severity === 'HIGH' ? C.paper : C.ink,
                  fontFamily: mono,
                  fontSize: 13,
                  fontWeight: 600,
                  letterSpacing: '0.12em',
                  padding: '3px 8px',
                }}
              >
                {finding.severity}
              </span>
              <div
                style={{
                  marginTop: 10,
                  fontFamily: sans,
                  fontWeight: 800,
                  fontSize: 30,
                  lineHeight: 1.18,
                  letterSpacing: '-0.015em',
                  color: C.ink,
                }}
              >
                {finding.title}
              </div>
              <div
                style={{
                  marginTop: 8,
                  fontFamily: mono,
                  fontSize: 14,
                  letterSpacing: '0.04em',
                  color: C.muted,
                }}
              >
                {finding.meta}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
}
