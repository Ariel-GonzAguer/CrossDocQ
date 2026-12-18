import { AbsoluteFill, useCurrentFrame } from "remotion";
import { fadeUp, progress } from "../anim";
import { Display, Label } from "../components/primitives";
import { C, PAD } from "../theme";
import { sans } from "../fonts";

/**
 * Chapter 01 thesis: the product reads a whole document set in one request.
 */
export function ThesisScene() {
  const frame = useCurrentFrame();
  const noteRule = progress(frame, 18, 20) * 404;

  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <div style={{ position: "absolute", left: PAD, top: 320 }}>
        <Display size={108} style={fadeUp(frame, 4, 16)}>
          THE WHOLE CORPUS.
        </Display>
        <Display size={108} color={C.alert} style={fadeUp(frame, 12, 16)}>
          ONE REQUEST.
        </Display>
      </div>

      <div style={{ position: "absolute", right: PAD, top: 320, width: 404 }}>
        <div
          style={{
            height: 3,
            width: noteRule,
            background: C.ink,
            marginBottom: 24,
            opacity: progress(frame, 18, 12),
          }}
        />
        <div style={fadeUp(frame, 24, 16)}>
          <Label color={C.muted} size={17} style={{ marginBottom: 14 }}>
            What it catches
          </Label>
          <p
            style={{
              margin: 0,
              fontFamily: sans,
              fontWeight: 500,
              fontSize: 27,
              lineHeight: 1.36,
              color: C.muted,
              letterSpacing: "-0.01em",
            }}
          >
            Contradictions, broken references and stale rules across documents, each with an exact,
            verified citation.
          </p>
        </div>
      </div>
    </AbsoluteFill>
  );
}
