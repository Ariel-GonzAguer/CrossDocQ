import { AbsoluteFill, useCurrentFrame } from "remotion";
import { fadeUp } from "../anim";
import { Display, Label, Rail } from "../components/primitives";
import { C, PAD } from "../theme";
import { mono, sans } from "../fonts";

const FILES = [
  "data-retention-policy.md",
  "vendor-security-addendum.md",
  "incident-response-runbook.md",
  "employee-handbook-excerpt.md",
];

const OUTPUTS = [
  { label: "Contradiction", color: C.alert },
  { label: "Broken reference", color: C.signal },
  { label: "Stale rule", color: C.blue },
  { label: "Risk", color: C.brown },
];

/**
 * Chapter 02 mechanism: the corpus goes in whole, one request, one model, typed findings out.
 */
export function MechanismScene() {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Rail left="MECHANISM" right={<span>8,621 CHARACTERS · 2,156 TOKENS · 4 DOCUMENTS</span>} />

      {/* Input files */}
      <div
        style={{
          position: "absolute",
          left: PAD,
          top: 280,
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        {FILES.map((file, i) => (
          <div
            key={file}
            style={{
              width: 480,
              height: 58,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              border: `2px solid ${C.ink}`,
              padding: "0 18px",
              fontFamily: mono,
              fontSize: 20,
              color: C.ink,
              ...fadeUp(frame, 8 + i * 8, 12, 16),
            }}
          >
            <span>{file}</span>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: C.alert }} />
          </div>
        ))}
      </div>

      {/* Request and model */}
      <div style={{ position: "absolute", left: 640, top: 240, width: 680 }}>
        <div
          style={{
            background: C.ink,
            color: C.paper,
            padding: "22px 26px 26px",
            ...fadeUp(frame, 6, 14, 20),
          }}
        >
          <Label color={C.signal} size={17}>
            01 · One request
          </Label>
          <Display size={68} color={C.paper} style={{ marginTop: 10 }}>
            1 REQUEST
          </Display>
        </div>

        <div
          style={{
            marginTop: 30,
            border: `3px solid ${C.ink}`,
            background: C.paper,
            padding: "24px 26px 26px",
            ...fadeUp(frame, 24, 14, 20),
          }}
        >
          <Label color={C.alert} size={17}>
            02 · Model
          </Label>
          <Display size={52} style={{ marginTop: 10 }}>
            SUBQ SAVANT
          </Display>
          <div
            style={{
              marginTop: 12,
              fontFamily: mono,
              fontSize: 16,
              letterSpacing: "0.12em",
              color: C.muted,
            }}
          >
            4M TOKEN CONTEXT · NO CHUNKING · NO RAG
          </div>
        </div>
      </div>

      {/* Output legend */}
      <div style={{ position: "absolute", left: 1420, top: 330 }}>
        <Label size={17} style={fadeUp(frame, 36, 12)}>
          03 · Output
        </Label>
        <div style={{ marginTop: 26, display: "flex", flexDirection: "column", gap: 22 }}>
          {OUTPUTS.map((item, i) => (
            <div
              key={item.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                ...fadeUp(frame, 44 + i * 8, 12, 12),
              }}
            >
              <span style={{ width: 16, height: 16, background: item.color }} />
              <span
                style={{
                  fontFamily: sans,
                  fontWeight: 800,
                  fontSize: 24,
                  letterSpacing: "0.02em",
                  textTransform: "uppercase",
                  color: C.ink,
                }}
              >
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
}
