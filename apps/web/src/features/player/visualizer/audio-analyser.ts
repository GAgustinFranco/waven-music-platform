import { audioEngine } from '../audio-engine';
import { BIN_COUNT, FFT_SIZE } from './levels';

/**
 * One Web Audio graph for the whole page: each engine `<audio>` → a single
 * analyser → the speakers. Built lazily, the first time a visualizer needs
 * data while something plays (so after a user gesture), because routing an
 * element through Web Audio cannot be undone and a `MediaElementAudioSourceNode`
 * can only be created once per element.
 */
class AudioAnalyser {
  private context: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private routed = new WeakSet<HTMLMediaElement>();
  private data = new Uint8Array(BIN_COUNT);

  /** Latest byte frequency data, or `null` when Web Audio is not available (yet). */
  read(): Uint8Array | null {
    const analyser = this.connect();
    if (!analyser) {
      return null;
    }
    analyser.getByteFrequencyData(this.data);
    return this.data;
  }

  private connect(): AnalyserNode | null {
    if (typeof AudioContext === 'undefined') {
      return null;
    }
    if (!this.context) {
      this.context = new AudioContext();
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = FFT_SIZE;
      this.analyser.smoothingTimeConstant = 0.8;
      this.analyser.connect(this.context.destination);
    }
    const { context, analyser } = this;
    if (!analyser) {
      return null;
    }
    if (context.state === 'suspended') {
      void context.resume().catch(() => undefined);
      // Routing into a suspended context would mute the music: wait until it runs.
      return null;
    }
    for (const element of audioEngine.mediaElements) {
      if (!this.routed.has(element) && isSameOriginSource(element)) {
        context.createMediaElementSource(element).connect(analyser);
        this.routed.add(element);
      }
    }
    return analyser;
  }
}

/**
 * Only same-origin sources (the `/api` proxy) or CORS-mode elements can be read;
 * anything else plays as silence once routed through Web Audio.
 */
function isSameOriginSource(element: HTMLMediaElement): boolean {
  if (!element.src) {
    return false;
  }
  try {
    return (
      new URL(element.src, window.location.href).origin === window.location.origin ||
      element.crossOrigin !== null
    );
  } catch {
    return false;
  }
}

export const audioAnalyser = new AudioAnalyser();
