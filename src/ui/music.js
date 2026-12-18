// Title/background music: one looping Suno track (music/huusli-jagd-titel.mp3), played in the
// menu, the lobbies and the game. Separate from the sound effects (sound.js): its own
// on/off and its own volume, both kept in localStorage. The file is only fetched on the first
// user gesture (browsers block audio before that anyway); a load failure is a console warning,
// never a player-facing error. The <audio> element goes through a GainNode so the level also
// works on iPhone, where audio.volume is read-only.

const TRACK_URL = new URL('../../music/huusli-jagd-titel.mp3', import.meta.url).href;
const KEY_ON = 'hj.music';
const KEY_VOLUME = 'hj.musicVolume';

// Loudness tuning: the slider runs 0-100 %, 100 % equals MUSIC_MAX_GAIN. The Suno file is
// normalised to -16 LUFS, much louder than the synthesized cues, so keep this well below 1.
export const MUSIC_MAX_GAIN = 0.35;
export const DEFAULT_VOLUME = 50; // percent, shown on the slider at first start
const FADE_SECONDS = 1;

export function clampVolume(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return DEFAULT_VOLUME;
  return Math.min(100, Math.max(0, n));
}

export function gainFor(volumePercent) {
  return (clampVolume(volumePercent) / 100) * MUSIC_MAX_GAIN;
}

function readStored(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // no storage: the choice lives for this page only
  }
}

export function storedEnabled() {
  return readStored(KEY_ON) !== '0';
}

export function storedVolume() {
  const raw = readStored(KEY_VOLUME);
  return raw === null ? DEFAULT_VOLUME : clampVolume(raw);
}

function createMusic() {
  let enabled = storedEnabled();
  let volume = storedVolume();
  let ctx = null;
  let audio = null;
  let gain = null;
  const listeners = new Set();

  function targetGain() {
    return enabled ? gainFor(volume) : 0;
  }

  function applyGain(seconds) {
    if (!ctx || !gain) return;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(targetGain(), now + seconds);
  }

  function ensurePlaying() {
    if (!audio || !enabled) return;
    audio.play?.().catch((err) => console.warn('Music could not start', err));
  }

  function start() {
    window.removeEventListener('pointerdown', start);
    window.removeEventListener('keydown', start);
    if (ctx) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      ctx = new Ctx();
      audio = new Audio();
      audio.preload = 'none';
      audio.loop = true;
      audio.src = TRACK_URL;
      audio.addEventListener('error', () => console.warn('Music file could not be loaded', TRACK_URL));
      gain = ctx.createGain();
      gain.gain.value = 0;
      ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
      ctx.resume?.();
      applyGain(FADE_SECONDS);
      ensurePlaying();
    } catch (err) {
      console.warn('Music is not available', err);
      ctx = null;
      audio = null;
    }
  }
  window.addEventListener('pointerdown', start);
  window.addEventListener('keydown', start);

  function changed() {
    listeners.forEach((fn) => fn({ enabled, volume }));
  }

  return {
    enabled: () => enabled,
    volume: () => volume,
    setEnabled(on) {
      enabled = !!on;
      writeStored(KEY_ON, enabled ? '1' : '0');
      applyGain(FADE_SECONDS);
      ensurePlaying();
      changed();
    },
    toggle() {
      this.setEnabled(!enabled);
    },
    setVolume(percent) {
      volume = clampVolume(percent);
      writeStored(KEY_VOLUME, String(volume));
      applyGain(0.05);
      changed();
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

let instance = null;

export function getMusic() {
  if (!instance) instance = createMusic();
  return instance;
}
