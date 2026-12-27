import {
  getAudioExtension,
  parseFlacTagsBytes,
  parseId3v1Bytes,
  parseOggVorbisTagsBytes,
} from './audioFormats';

/**
 * Synthesizes musical stereo WAV blobs client-side so built-in tracks play
 * genuine, pleasant ambient/indie/jazz audio and feed live FFT frequencies
 * into the Web Audio 10-band equalizer and spectrum analyzer.
 * Also parses ID3v2 tags (title, artist, album, embedded cover art) from local MP3s.
 */

interface SynthRecipe {
  bpm: number;
  chords: number[][];
  waveform: 'sine' | 'triangle' | 'warm-saw';
  bassGain: number;
  padGain: number;
  arpGain: number;
  pulse: boolean;
  durationSec: number;
}

const RECIPES: Record<string, SynthRecipe> = {
  midnight: {
    bpm: 84,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [164.81, 196.0, 246.94, 329.63], // Em7
      [220.0, 261.63, 329.63, 392.0], // Am7
    ],
    waveform: 'sine',
    bassGain: 0.24,
    padGain: 0.16,
    arpGain: 0.12,
    pulse: true,
    durationSec: 28,
  },
  acoustic: {
    bpm: 92,
    chords: [
      [196.0, 246.94, 293.66, 392.0], // G
      [164.81, 196.0, 246.94, 329.63], // Em
      [130.81, 196.0, 261.63, 329.63], // C
      [146.83, 220.0, 293.66, 369.99], // D
    ],
    waveform: 'triangle',
    bassGain: 0.18,
    padGain: 0.13,
    arpGain: 0.16,
    pulse: false,
    durationSec: 26,
  },
  synthwave: {
    bpm: 108,
    chords: [
      [220.0, 261.63, 329.63, 440.0], // Am
      [174.61, 220.0, 261.63, 349.23], // F
      [130.81, 196.0, 261.63, 329.63], // C
      [196.0, 246.94, 293.66, 392.0], // G
    ],
    waveform: 'warm-saw',
    bassGain: 0.28,
    padGain: 0.14,
    arpGain: 0.14,
    pulse: true,
    durationSec: 24,
  },
  jazz: {
    bpm: 78,
    chords: [
      [146.83, 207.65, 261.63, 329.63], // Dm9-ish
      [196.0, 246.94, 311.13, 349.23], // G7alt
      [130.81, 164.81, 246.94, 293.66], // Cmaj9
      [220.0, 261.63, 311.13, 392.0], // A7alt
    ],
    waveform: 'sine',
    bassGain: 0.2,
    padGain: 0.18,
    arpGain: 0.1,
    pulse: false,
    durationSec: 28,
  },
  lofi: {
    bpm: 74,
    chords: [
      [155.56, 196.0, 233.08, 293.66], // Ebmaj7
      [130.81, 155.56, 196.0, 233.08], // Cm7
      [174.61, 207.65, 261.63, 311.13], // Fm7
      [116.54, 174.61, 207.65, 261.63], // Bb9
    ],
    waveform: 'triangle',
    bassGain: 0.22,
    padGain: 0.15,
    arpGain: 0.1,
    pulse: true,
    durationSec: 30,
  },
  ambient: {
    bpm: 64,
    chords: [
      [130.81, 196.0, 246.94, 329.63],
      [146.83, 220.0, 261.63, 329.63],
      [164.81, 246.94, 293.66, 392.0],
      [130.81, 196.0, 261.63, 293.66],
    ],
    waveform: 'sine',
    bassGain: 0.18,
    padGain: 0.19,
    arpGain: 0.08,
    pulse: false,
    durationSec: 30,
  },
};

const synthUrlCache = new Map<string, string>();

function softOsc(phase: number, type: SynthRecipe['waveform']): number {
  const s = Math.sin(phase);
  if (type === 'sine') return s;
  if (type === 'triangle') return (2 / Math.PI) * Math.asin(s);
  // Warm filtered sawtooth approximation (first 4 harmonics)
  return (s + 0.45 * Math.sin(phase * 2) + 0.25 * Math.sin(phase * 3) + 0.12 * Math.sin(phase * 4)) * 0.68;
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export function getSynthTrackUrl(presetKey: string = 'midnight'): string {
  const cached = synthUrlCache.get(presetKey);
  if (cached) return cached;

  const recipe = RECIPES[presetKey] ?? RECIPES.midnight;
  const sampleRate = 22050;
  const numChannels = 2;
  const numSamples = Math.floor(sampleRate * recipe.durationSec);
  const bytesPerSample = 2;
  const dataSize = numSamples * numChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  const beatSec = 60 / recipe.bpm;
  const barSec = beatSec * 4;
  const twoPi = Math.PI * 2;
  let offset = 44;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const barPos = t / barSec;
    const chordIdx = Math.floor(barPos) % recipe.chords.length;
    const chordLocal = (t % barSec) / barSec;
    const chord = recipe.chords[chordIdx];

    // Smooth pad envelope
    const padEnv =
      Math.min(1, chordLocal / 0.14) * Math.min(1, (1 - chordLocal) / 0.12) * 0.85 + 0.15;

    let leftPad = 0;
    let rightPad = 0;
    for (let n = 0; n < chord.length; n++) {
      const f = chord[n];
      const detune = (n % 2 === 0 ? 1 : -1) * 0.0022;
      const wL = softOsc(twoPi * f * (1 + detune) * t, recipe.waveform);
      const wR = softOsc(twoPi * f * (1 - detune) * t + n * 0.35, recipe.waveform);
      leftPad += wL;
      rightPad += wR;
    }
    leftPad = (leftPad / chord.length) * recipe.padGain * padEnv;
    rightPad = (rightPad / chord.length) * recipe.padGain * padEnv;

    // Warm sub bass
    const bassFreq = chord[0] / 2;
    const beatLocal = (t % beatSec) / beatSec;
    const bassEnv = recipe.pulse ? 0.55 + 0.45 * Math.exp(-beatLocal * 3.8) : 0.85;
    const bass =
      (Math.sin(twoPi * bassFreq * t) * 0.78 + Math.sin(twoPi * bassFreq * 2 * t) * 0.22) *
      recipe.bassGain *
      bassEnv;

    // Gentle melodic arpeggio
    const stepDur = beatSec / 2;
    const stepIdx = Math.floor(t / stepDur) % 8;
    const stepLocal = (t % stepDur) / stepDur;
    const noteMap = [0, 2, 1, 3, 2, 3, 1, 0];
    const arpFreq = chord[noteMap[stepIdx] % chord.length] * 2;
    const arpEnv = Math.exp(-stepLocal * 4.5) * Math.min(1, stepLocal / 0.03);
    const arp = Math.sin(twoPi * arpFreq * t) * recipe.arpGain * arpEnv;
    const arpPan = stepIdx % 2 === 0 ? 0.65 : 0.35;

    // Soft rhythmic pulse kick on beat
    let kick = 0;
    if (recipe.pulse) {
      const kEnv = Math.exp(-beatLocal * 11);
      const kPitch = 52 + 88 * Math.exp(-beatLocal * 22);
      kick = Math.sin(twoPi * kPitch * (t % beatSec)) * kEnv * 0.22;
    }

    // Master fade in/out so looping is seamless and click-free
    const masterEnv =
      Math.min(1, t / 0.4) * Math.min(1, (recipe.durationSec - t) / 0.6);

    const sampleL = Math.max(-0.98, Math.min(0.98, (leftPad + bass + arp * arpPan + kick) * masterEnv));
    const sampleR = Math.max(-0.98, Math.min(0.98, (rightPad + bass + arp * (1 - arpPan) + kick) * masterEnv));

    view.setInt16(offset, Math.round(sampleL * 32767), true);
    view.setInt16(offset + 2, Math.round(sampleR * 32767), true);
    offset += 4;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  synthUrlCache.set(presetKey, url);
  return url;
}

export interface ParsedAudioTags {
  title?: string;
  artist?: string;
  album?: string;
  genre?: string;
  coverArt?: string;
  lyrics?: string;
}

function decodeTextFrame(bytes: Uint8Array): string {
  if (bytes.length <= 1) return '';
  const encoding = bytes[0];
  const payload = bytes.subarray(1);
  try {
    if (encoding === 1 || encoding === 2) {
      return new TextDecoder('utf-16').decode(payload).replace(/\0/g, '').trim();
    }
    if (encoding === 3) {
      return new TextDecoder('utf-8').decode(payload).replace(/\0/g, '').trim();
    }
    return new TextDecoder('iso-8859-1').decode(payload).replace(/\0/g, '').trim();
  } catch {
    return '';
  }
}

export async function parseId3v2Tags(file: File): Promise<ParsedAudioTags> {
  const tags: ParsedAudioTags = {};
  try {
    const slice = file.slice(0, Math.min(file.size, 512 * 1024));
    const ab = await slice.arrayBuffer();
    const bytes = new Uint8Array(ab);
    if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
      return tags;
    }

    const version = bytes[3];
    if (version !== 3 && version !== 4) return tags;

    const tagSize =
      ((bytes[6] & 0x7f) << 21) |
      ((bytes[7] & 0x7f) << 14) |
      ((bytes[8] & 0x7f) << 7) |
      (bytes[9] & 0x7f);

    const end = Math.min(bytes.length, 10 + tagSize);
    let pos = 10;

    while (pos + 10 <= end) {
      const frameId = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

      const frameSize =
        version === 4
          ? ((bytes[pos + 4] & 0x7f) << 21) |
            ((bytes[pos + 5] & 0x7f) << 14) |
            ((bytes[pos + 6] & 0x7f) << 7) |
            (bytes[pos + 7] & 0x7f)
          : ((bytes[pos + 4] << 24) >>> 0) +
            (bytes[pos + 5] << 16) +
            (bytes[pos + 6] << 8) +
            bytes[pos + 7];

      if (frameSize <= 0 || pos + 10 + frameSize > end) break;
      const frameData = bytes.subarray(pos + 10, pos + 10 + frameSize);

      if (frameId === 'TIT2') tags.title = decodeTextFrame(frameData);
      else if (frameId === 'TPE1') tags.artist = decodeTextFrame(frameData);
      else if (frameId === 'TALB') tags.album = decodeTextFrame(frameData);
      else if (frameId === 'TCON') {
        tags.genre = decodeTextFrame(frameData).replace(/^\(\d+\)/, '').trim();
      } else if (frameId === 'USLT' && frameData.length > 5) {
        // Skip encoding (1) + lang (3) + description terminator
        let descEnd = 4;
        while (descEnd < frameData.length && frameData[descEnd] !== 0) descEnd++;
        const lyricText = new TextDecoder('utf-8')
          .decode(frameData.subarray(Math.min(frameData.length, descEnd + 1)))
          .replace(/\0/g, '')
          .trim();
        if (lyricText) tags.lyrics = lyricText;
      } else if (frameId === 'APIC' && frameData.length > 10 && !tags.coverArt) {
        let mimeEnd = 1;
        while (mimeEnd < frameData.length && frameData[mimeEnd] !== 0) mimeEnd++;
        const mime =
          new TextDecoder('iso-8859-1').decode(frameData.subarray(1, mimeEnd)) || 'image/jpeg';
        let descEnd = mimeEnd + 2;
        while (descEnd < frameData.length && frameData[descEnd] !== 0) descEnd++;
        const imgBytes = frameData.subarray(descEnd + 1);
        if (imgBytes.length > 64) {
          const blob = new Blob([imgBytes], { type: mime });
          tags.coverArt = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
            reader.onerror = () => resolve('');
            reader.readAsDataURL(blob);
          });
        }
      }

      pos += 10 + frameSize;
    }
  } catch {
    // Gracefully fall back to filename metadata
  }
  return tags;
}

export function probeAudioDuration(url: string): Promise<number> {
  return probeAudioDurationStrict(url).then((d) => d ?? 180);
}

export function probeAudioDurationStrict(url: string): Promise<number | null> {
  return new Promise((resolve) => {
    const audio = new Audio();
    const timer = window.setTimeout(() => {
      audio.src = '';
      resolve(null);
    }, 3500);
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : null;
      audio.src = '';
      resolve(dur);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      audio.src = '';
      resolve(null);
    };
    audio.src = url;
  });
}

export async function parseAllAudioTags(file: File): Promise<ParsedAudioTags> {
  const tags: ParsedAudioTags = {};
  const ext = getAudioExtension(file.name);

  try {
    // 1. Try ID3v2 header (MP3, WAV, AIFF, etc.)
    const id3v2 = await parseId3v2Tags(file);
    Object.assign(tags, id3v2);

    // 2. Try FLAC Vorbis comment block if missing core metadata
    if ((ext === 'flac' || ext === 'fla') && (!tags.title || !tags.artist || !tags.album)) {
      const head = new Uint8Array(await file.slice(0, Math.min(file.size, 256 * 1024)).arrayBuffer());
      const flac = parseFlacTagsBytes(head);
      if (!tags.title && flac.title) tags.title = flac.title;
      if (!tags.artist && flac.artist) tags.artist = flac.artist;
      if (!tags.album && flac.album) tags.album = flac.album;
      if (!tags.genre && flac.genre) tags.genre = flac.genre;
    }

    // 3. Try OGG/Opus Vorbis comments
    if ((ext === 'ogg' || ext === 'oga' || ext === 'opus' || ext === 'spx') && (!tags.title || !tags.artist)) {
      const head = new Uint8Array(await file.slice(0, Math.min(file.size, 64 * 1024)).arrayBuffer());
      const ogg = parseOggVorbisTagsBytes(head);
      if (!tags.title && ogg.title) tags.title = ogg.title;
      if (!tags.artist && ogg.artist) tags.artist = ogg.artist;
      if (!tags.album && ogg.album) tags.album = ogg.album;
      if (!tags.genre && ogg.genre) tags.genre = ogg.genre;
    }

    // 4. Fallback ID3v1 tail tags (128 bytes at end of file)
    if (file.size >= 128 && (!tags.title || !tags.artist)) {
      const tail = new Uint8Array(await file.slice(file.size - 128).arrayBuffer());
      const v1 = parseId3v1Bytes(tail);
      if (!tags.title && v1.title) tags.title = v1.title;
      if (!tags.artist && v1.artist) tags.artist = v1.artist;
      if (!tags.album && v1.album) tags.album = v1.album;
      if (!tags.genre && v1.genre) tags.genre = v1.genre;
    }
  } catch {
    // Gracefully fall back to filename metadata
  }

  return tags;
}
