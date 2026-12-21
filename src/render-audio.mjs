// Run with Node.js to regenerate all 16-bit PCM WAVs from sound.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { soundNames, renderSound, sampleRate } from './sound.mjs';

const directory = new URL('./audio/', import.meta.url);
mkdirSync(directory, { recursive: true });
for (const name of soundNames) {
  const pcm = renderSound(name);
  const bytes = pcm.length * 2;
  const wav = Buffer.alloc(bytes + 44);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + bytes, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(bytes, 40);
  let sum = 0, peak = 0;
  pcm.forEach((v, i) => {
    if (!Number.isFinite(v) || Math.abs(v) >= 1) throw new Error('Invalid PCM: ' + name);
    peak = Math.max(peak, Math.abs(v));
    sum += v*v;
    wav.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  });
  if (peak < .1 || Math.abs(pcm[0]) > .00001 || Math.abs(pcm.at(-1)) > .00001)
    throw new Error('Silent sound or missing fade: ' + name);
  writeFileSync(new URL(name + '.wav', directory), wav);
  console.log(name, (pcm.length / sampleRate).toFixed(3) + 's',
    'peak', peak.toFixed(3), 'RMS', (10*Math.log10(sum/pcm.length)).toFixed(1) + ' dBFS');
}
