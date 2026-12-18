/**
 * Generates the English voice-over with ElevenLabs, one clip per scene,
 * and stores the word timestamps so captions can follow the real audio.
 *
 * Setup: create video/.env.local (gitignored) with
 *   ELEVENLABS_API_KEY=...
 *   ELEVENLABS_VOICE_ID=...   (optional, browse at elevenlabs.io/app/voice-library)
 *
 * Usage: pnpm vo
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

/** Reads KEY=value pairs from video/.env.local into process.env. */
async function loadEnv() {
  try {
    const raw = await readFile(path.join(root, '.env.local'), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
      }
    }
  } catch {
    // No .env.local: fall back to the real environment.
  }
}

await loadEnv();

const apiKey = process.env.ELEVENLABS_API_KEY;
const voiceId = process.env.ELEVENLABS_VOICE_ID ?? 'JBFqnCBsd6RMkjVDRZzb'; // George
const modelId = process.env.ELEVENLABS_MODEL_ID ?? 'eleven_multilingual_v2';

if (!apiKey) {
  console.error('Missing ELEVENLABS_API_KEY. Add it to video/.env.local.');
  process.exit(1);
}

const script = JSON.parse(await readFile(path.join(root, 'src', 'data', 'vo.json'), 'utf8'));
const outDir = path.join(root, 'public', 'vo');
await mkdir(outDir, { recursive: true });

const timestamps = [];

for (const line of script.lines) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: line.text,
      model_id: modelId,
      voice_settings: { stability: 0.45, similarity_boost: 0.75, style: 0, use_speaker_boost: true },
    }),
  });

  if (!response.ok) {
    console.error(`ElevenLabs error on "${line.scene}": ${response.status} ${await response.text()}`);
    process.exit(1);
  }

  const data = await response.json();
  const audio = data.audio_base64 ?? data.audio;
  if (!audio) {
    console.error(`No audio in the response for "${line.scene}": ${Object.keys(data).join(', ')}`);
    process.exit(1);
  }

  const file = `${line.scene}.mp3`;
  await writeFile(path.join(outDir, file), Buffer.from(audio, 'base64'));
  timestamps.push({ ...line, file, alignment: data.alignment ?? data.timestamps ?? null });
  console.log(`wrote public/vo/${file}`);
}

await writeFile(path.join(outDir, 'timestamps.json'), JSON.stringify(timestamps, null, 2));
console.log('wrote public/vo/timestamps.json');
