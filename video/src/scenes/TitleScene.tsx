import { AbsoluteFill, useCurrentFrame } from "remotion";
import { fadeUp, progress, wipe } from "../anim";
import { Chrome, Display, Rail } from "../components/primitives";
import { C, PAD } from "../theme";

/**
 * Chapter 01 opening card: the product name, a signal rule and the one-line premise.
 */
export function TitleScene() {
  const frame = useCurrentFrame();
  const ruleWidth = wipe(frame, 16, 26, 470);
  const title = fadeUp(frame, 4, 18, 46);

  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Rail tone="dark" left="CONTEXTMAXXING · DOCUMENT INTELLIGENCE" />

      <div style={{ position: "absolute", left: PAD, top: 236 }}>
        <div style={{ overflow: "hidden", paddingBottom: 24 }}>
          <Display size={232} color={C.paper} style={title}>
            CrossDocQ
          </Display>
        </div>
        <div
          style={{
            height: 10,
            width: ruleWidth,
            marginTop: 30,
            background: C.signal,
            opacity: progress(frame, 16, 10),
          }}
        />
      </div>

      <Chrome tone="dark" left="SUBQ SAVANT · 4M TOKEN CONTEXT" right="DOCUMENT INTELLIGENCE" />
    </AbsoluteFill>
  );
}
