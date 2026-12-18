import { loadFont as loadArchivoBlack } from "@remotion/google-fonts/ArchivoBlack";
import { loadFont as loadPlexMono } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";

const archivoBlack = loadArchivoBlack();
const plexMono = loadPlexMono("normal", {
  weights: ["400", "500", "600"],
  subsets: ["latin"],
});
const inter = loadInter("normal", {
  weights: ["500", "700", "800"],
  subsets: ["latin"],
});

/** Ultra-heavy grotesque for headlines and oversized figures. */
export const display = archivoBlack.fontFamily;
/** Monospaced face for rails, labels, metadata and logs. */
export const mono = plexMono.fontFamily;
/** Humanist sans for captions, notes and finding titles. */
export const sans = inter.fontFamily;
