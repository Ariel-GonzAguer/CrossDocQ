import { Composition } from 'remotion';
import { Demo } from './Demo';
import { DURATION, FPS, HEIGHT, WIDTH } from './theme';

/** Registers every renderable composition of the demo. */
export function RemotionRoot() {
  return (
    <Composition
      id="CrossDocQDemo"
      component={Demo}
      durationInFrames={DURATION}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  );
}
