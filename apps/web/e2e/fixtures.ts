import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const STATE_FILE = join(__dirname, '.state', 'catalog.json');

/** The catalog that the global setup uploads through the admin API. */
export interface SeededCatalog {
  artist: string;
  albumId: string;
  albumTitle: string;
  trackTitle: string;
}

export function seededCatalog(): SeededCatalog {
  return JSON.parse(readFileSync(STATE_FILE, 'utf8')) as SeededCatalog;
}

/** A unique email, so runs never share a listener. */
export const listenerEmail = () =>
  `listener-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@e2e.test`;

/** A 440 Hz sine as 16-bit mono PCM WAV, so the tests need no audio files. */
export function sineWav(seconds = 20, sampleRate = 22_050): Buffer {
  const samples = seconds * sampleRate;
  const data = Buffer.alloc(samples * 2);
  for (let index = 0; index < samples; index += 1) {
    const value = Math.sin((2 * Math.PI * 440 * index) / sampleRate) * 0.3 * 0x7fff;
    data.writeInt16LE(Math.round(value), index * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'latin1');
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8, 'latin1');
  header.write('fmt ', 12, 'latin1');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36, 'latin1');
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

/** A 1×1 PNG for the album cover. */
export const COVER_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
  'base64',
);
