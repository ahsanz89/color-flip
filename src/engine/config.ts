export const COLORS = ['#FF5A5F', '#FFC145', '#3DDC97', '#4DA3FF'] as const; // red, amber, green, blue
export const SYMBOLS = ['●', '■', '▲', '◆'] as const; // shape cue per colour (accessibility)
export const COLOR_NAMES = ['Red circle', 'Amber square', 'Green triangle', 'Blue diamond'] as const;

export const W = {
  width: 360,
  segW: 90,
  rowH: 30,
  orbR: 13,
  orbY: 150,
  startScroll: 130,
  maxScroll: 300,
  scrollPerSec: 3,
  maxShift: 70, // dwell per segment = segW / shift >= 1.28s
  minGapTime: 1.15, // seconds between consecutive rows reaching the orb
  hitForgiveness: 2,
  lockDistance: 140, // rows stop sliding this far above the orb, so the colour at contact is fixed and the player has >= lockDistance/maxScroll seconds to react
};
export const MIN_DWELL = W.segW / W.maxShift;
