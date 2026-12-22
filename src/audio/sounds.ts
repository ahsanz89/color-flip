import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

/** 'tap' is the buttons. Each outfit has its own note, so the pegs can be followed by ear. */
const FILES = {
  tap: require('../../assets/sounds/tap.wav'),
  rain: require('../../assets/sounds/rain.wav'),
  sun: require('../../assets/sounds/sun.wav'),
  snow: require('../../assets/sounds/snow.wav'),
  wind: require('../../assets/sounds/wind.wav'),
  clear: require('../../assets/sounds/clear.wav'),
  oops: require('../../assets/sounds/oops.wav'),
  rainbow: require('../../assets/sounds/rainbow.wav'),
  late: require('../../assets/sounds/late.wav'),
  refill: require('../../assets/sounds/refill.wav'),
  place: require('../../assets/sounds/place.wav'),
  count: require('../../assets/sounds/count.wav'),
  best: require('../../assets/sounds/best.wav'),
  rest: require('../../assets/sounds/rest.wav'),
};
export type SoundName = keyof typeof FILES;
const VOLUME: Record<SoundName, number> = {
  tap: 0.4, rain: 0.5, sun: 0.5, snow: 0.5, wind: 0.5, clear: 0.4, oops: 0.6, rainbow: 0.6, late: 0.45, refill: 0.5, place: 0.5, count: 0.45, best: 0.6, rest: 0.5,
};
/** The sound of putting on each outfit, in peg order. */
export const OUTFIT_SOUNDS: SoundName[] = ['rain', 'sun', 'snow', 'wind'];

let players: Partial<Record<SoundName, AudioPlayer>> = {};
let music: AudioPlayer | null = null;

/** Audio is decoration: if the device cannot play it, the game carries on silently. */
const quietly = (fn: () => void) => { try { fn(); } catch { /* no audio on this device */ } };

export function loadSounds() {
  quietly(() => {
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
    for (const name of Object.keys(FILES) as SoundName[]) {
      const p = createAudioPlayer(FILES[name]);
      p.volume = VOLUME[name];
      players[name] = p;
    }
    music = createAudioPlayer(require('../../assets/sounds/music.wav'));
    music.loop = true;
    music.volume = 0.28;
  });
}
export function unloadSounds() {
  quietly(() => { Object.values(players).forEach((p) => p?.remove()); music?.remove(); });
  players = {};
  music = null;
}
export function playSound(name: SoundName) {
  quietly(() => {
    const p = players[name];
    if (!p) return;
    p.seekTo(0).catch(() => {});
    p.play();
  });
}
export function setMusic(on: boolean) { quietly(() => (on ? music?.play() : music?.pause())); }
