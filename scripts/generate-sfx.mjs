// Procedural WAV sound effect generator (zero external dependencies)
// Synthesizes crisp Bosphorus / clockwork cues matching the original SoundEngine design.
import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 22050;
const OUT_DIR = path.resolve(process.cwd(), 'assets', 'sfx');

fs.mkdirSync(OUT_DIR, { recursive: true });

function encodeWav(samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28); // Byte rate
  buffer.writeUInt16LE(2, 32); // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-0.95, Math.min(0.95, samples[i]));
    buffer.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  return buffer;
}

function generateCue(name, durationSec, sampleFn) {
  const count = Math.floor(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(count);
  let noiseSeed = 0x19870000;
  const nextNoise = () => {
    noiseSeed = (Math.imul(noiseSeed, 1664525) + 1013904223) >>> 0;
    return (noiseSeed / 0xffffffff) * 2 - 1;
  };

  for (let i = 0; i < count; i++) {
    const t = i / SAMPLE_RATE;
    const norm = t / durationSec;
    samples[i] = sampleFn(t, norm, nextNoise) * 0.42;
  }

  const filePath = path.join(OUT_DIR, `${name}.wav`);
  fs.writeFileSync(filePath, encodeWav(samples));
  console.log(`Generated ${filePath} (${samples.length * 2 + 44} bytes)`);
}

generateCue('tap', 0.09, (t) => {
  const env = Math.exp(-t * 42);
  return Math.sin(2 * Math.PI * 520 * t) * env * 0.5;
});

generateCue('ticketSlide', 0.16, (t, norm, noise) => {
  const env = Math.sin(Math.PI * norm) * Math.exp(-t * 8);
  const shimmer = Math.sin(2 * Math.PI * (340 + 220 * norm) * t);
  return (shimmer * 0.45 + noise() * 0.18) * env;
});

generateCue('clockTick', 0.36, (t) => {
  const strike = Math.exp(-t * 14) * Math.sin(2 * Math.PI * 880 * t);
  const bell = Math.exp(-t * 5.5) * Math.sin(2 * Math.PI * 440 * t);
  return strike * 0.4 + bell * 0.5;
});

generateCue('chime', 0.55, (t) => {
  const env = Math.exp(-t * 5);
  return (
    (Math.sin(2 * Math.PI * 523.25 * t) * 0.45 +
      Math.sin(2 * Math.PI * 659.25 * t) * 0.3 +
      Math.sin(2 * Math.PI * 783.99 * t) * 0.2) *
    env
  );
});

generateCue('unlock', 0.65, (t) => {
  const env1 = Math.exp(-t * 4.2);
  const env2 = t > 0.14 ? Math.exp(-(t - 0.14) * 4.0) : 0;
  const env3 = t > 0.26 ? Math.exp(-(t - 0.26) * 3.8) : 0;
  return (
    Math.sin(2 * Math.PI * 440 * t) * env1 * 0.35 +
    Math.sin(2 * Math.PI * 659.25 * t) * env2 * 0.35 +
    Math.sin(2 * Math.PI * 880 * t) * env3 * 0.35
  );
});

generateCue('steam', 0.7, (t, norm, noise) => {
  const env = Math.sin(Math.PI * norm) * 0.48;
  return noise() * env * (0.6 + 0.4 * Math.sin(2 * Math.PI * 4 * t));
});

generateCue('foghorn', 1.15, (t) => {
  const attack = Math.min(1, t / 0.18);
  const release = Math.max(0, 1 - Math.max(0, (t - 0.72) / 0.43));
  const env = attack * release;
  const base = Math.sin(2 * Math.PI * 130.81 * t) * 0.55;
  const fifth = Math.sin(2 * Math.PI * 196.0 * t) * 0.28;
  const overtone = Math.sin(2 * Math.PI * 261.63 * t) * 0.12;
  return (base + fifth + overtone) * env * 0.85;
});

generateCue('ending', 1.4, (t) => {
  const attack = Math.min(1, t / 0.15);
  const env = attack * Math.exp(-t * 1.8);
  return (
    (Math.sin(2 * Math.PI * 261.63 * t) * 0.32 +
      Math.sin(2 * Math.PI * 329.63 * t) * 0.26 +
      Math.sin(2 * Math.PI * 392.0 * t) * 0.24 +
      Math.sin(2 * Math.PI * 493.88 * t) * 0.18) *
    env
  );
});
