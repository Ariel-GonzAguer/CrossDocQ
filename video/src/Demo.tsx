import type { ReactNode } from 'react';
import { AbsoluteFill, Audio, Sequence, getStaticFiles, staticFile } from 'remotion';
import { Caption, H } from './components/primitives';
import { DURATION, SCENES, C } from './theme';
import vo from './data/vo.json';
import { ThesisScene } from './scenes/ThesisScene';
import { TitleScene } from './scenes/TitleScene';
import { MechanismScene } from './scenes/MechanismScene';
import { EvidenceScene } from './scenes/EvidenceScene';
import { NumbersScene } from './scenes/NumbersScene';
import { OutroScene } from './scenes/OutroScene';

type CaptionCue = { from: number; to: number; text: ReactNode };

/** Burned-in English subtitles, the only spoken track of the piece. */
const CAPTIONS: CaptionCue[] = [
  { from: 12, to: 96, text: <>Four documents that <H>contradict</H> each other.</> },
  { from: 108, to: 196, text: <>CrossDocQ reads them <H>together</H>, in one request.</> },
  { from: 208, to: 366, text: <>No chunking. No RAG. The <H>whole corpus</H> fits the context.</> },
  { from: 378, to: 502, text: <>Every finding with an <H>exact citation</H>: document and line.</> },
  { from: 506, to: 636, text: <>And every citation <H>verified</H> against the source.</> },
  { from: 648, to: 776, text: <>580K tokens in one request. <H>40 of 40</H> citations verified.</> },
  { from: 788, to: 896, text: <>CrossDocQ. <H>One request</H>. The whole corpus.</> },
];

const availableFiles = new Set(getStaticFiles().map((file) => file.name));

/**
 * Narration clips, one per scene. Skipped silently when public/vo is absent
 * so the project still renders as a silent piece.
 */
function VoiceOver() {
  return (
    <>
      {vo.lines
        .filter((line) => availableFiles.has(`vo/${line.scene}.mp3`))
        .map((line) => (
          <Sequence key={line.scene} from={line.from} durationInFrames={DURATION - line.from}>
            <Audio src={staticFile(`vo/${line.scene}.mp3`)} />
          </Sequence>
        ))}
    </>
  );
}

/**
 * The 30-second CrossDocQ demo: six editorial scenes, burned-in captions
 * and an optional voice-over track.
 */
export function Demo() {
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Sequence from={SCENES.title.from} durationInFrames={SCENES.title.duration}>
        <TitleScene />
      </Sequence>
      <Sequence from={SCENES.thesis.from} durationInFrames={SCENES.thesis.duration}>
        <ThesisScene />
      </Sequence>
      <Sequence from={SCENES.mechanism.from} durationInFrames={SCENES.mechanism.duration}>
        <MechanismScene />
      </Sequence>
      <Sequence from={SCENES.evidence.from} durationInFrames={SCENES.evidence.duration}>
        <EvidenceScene />
      </Sequence>
      <Sequence from={SCENES.numbers.from} durationInFrames={SCENES.numbers.duration}>
        <NumbersScene />
      </Sequence>
      <Sequence from={SCENES.outro.from} durationInFrames={SCENES.outro.duration}>
        <OutroScene />
      </Sequence>

      <VoiceOver />

      {CAPTIONS.map((cue) => (
        <Sequence key={cue.from} from={cue.from} durationInFrames={cue.to - cue.from}>
          <Caption>{cue.text}</Caption>
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
