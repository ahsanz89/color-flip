import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { PLACES, SLOTS, WORLD } from '../engine/config';
import { advance, createGame, multiplier, pause, resume, revive, secondsTo, tap } from '../engine/game';
import type { GameEvent, GameState, Mode, Phase, Weather } from '../engine/types';
import { DUCK, DuckBody, DuckFoot, Outfit, Rainbow, WeatherIcon, WeatherSheet, WeatherTile } from '../ui/Art';
import { Backdrop, Ground, type SceneFade } from '../ui/Backdrop';
import { C, F, WEATHER } from '../ui/theme';

export interface Forecast { id: number; main: Weather; alt: number; fog: boolean }
export interface Hud {
  phase: Phase; score: number; buttons: number; cocoa: number; mult: number; streak: number; bestStreak: number;
  passed: number; cleared: number; rainbows: number; justInTimes: number; revives: number; outfit: Weather; waiting: boolean;
  forecast: Forecast[];
}
export const EMPTY_HUD: Hud = {
  phase: 'ready', score: 0, buttons: 0, cocoa: 3, mult: 1, streak: 0, bestStreak: 0, passed: 0, cleared: 0, rainbows: 0, justInTimes: 0,
  revives: 0, outfit: 3, waiting: false, forecast: [],
};
export interface GameHandle { pause(): void; resume(): void; revive(): void; restart(): void }
/** What one reusable curtain view is showing. */
interface Look { id: number; main: Weather; alt: number; fog: boolean }

function toHud(s: GameState): Hud {
  'worklet';
  const forecast: Forecast[] = [];
  for (const c of s.curtains) if (c.result === 0 && forecast.length < 4) forecast.push({ id: c.id, main: c.main, alt: c.alt, fog: c.fog });
  return {
    phase: s.phase, score: s.score, buttons: s.buttons, cocoa: s.cocoa, mult: multiplier(s), streak: s.streak, bestStreak: s.bestStreak,
    passed: s.passed, cleared: s.cleared, rainbows: s.rainbows, justInTimes: s.justInTimes, revives: s.revivesUsed, outfit: s.outfit, waiting: s.waiting, forecast,
  };
}
function looksOf(s: GameState): (Look | null)[] {
  'worklet';
  const looks: (Look | null)[] = [];
  for (let i = 0; i < SLOTS; i++) looks.push(null);
  for (const c of s.curtains) looks[c.slot] = { id: c.id, main: c.main, alt: c.alt, fog: c.fog };
  return looks;
}
const newSeed = () => Math.floor(Math.random() * 0x7fffffff);
const DUCK_WIDTH = 122;
const PUFFS = 8;

/**
 * Draws and runs the game. The rules and every moving part run on the UI thread, so play stays
 * smooth while React is busy; React hears about it only when something happens (onEvents).
 */
export const GameView = forwardRef<GameHandle, {
  mode: Mode; easy?: boolean; skin: number; calm: boolean;
  /** Fixed walk for the daily challenge. */
  seed?: number; theme?: number;
  /** Where the ground is, as a share of the height, and where the weather hangs from, in pixels. */
  ground?: number; top: number;
  onEvents?: (events: GameEvent[], hud: Hud) => void;
}>(function GameView({ mode, easy = false, skin, calm, seed, theme = -1, ground, top, onEvents }, ref) {
  const { width, height } = useWindowDimensions();
  /** By default, just enough room is left under the path for the pegs. */
  const groundY = Math.round(height * (ground ?? Math.min(0.78, 1 - 212 / height)));
  const scale = Math.min(width / 360, (groundY - top) / 235);
  const viewWidth = width / scale;

  const initial = useMemo(() => createGame({ seed: seed ?? newSeed(), viewWidth, mode, easy, theme }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [looks, setLooks] = useState(() => looksOf(initial));
  const game = useSharedValue<GameState>(initial);
  const frame = useSharedValue(0);
  const fade = useSharedValue<SceneFade>({ from: 0, to: 0 });
  const fadeT = useSharedValue(1);
  const outfit = useSharedValue(initial.outfit as number);
  const pop = useSharedValue(1);
  const hop = useSharedValue(0);
  const wobble = useSharedValue(0);
  const rainbow = useSharedValue(0);
  const puff = useSharedValue(1);
  const puffKind = useSharedValue(0);
  const scroll = useDerivedValue(() => { void frame.value; return game.value.distance * scale; });

  const report = useCallback((events: GameEvent[], hud: Hud, next: (Look | null)[] | null) => {
    if (next) setLooks((old) => next.map((l, i) => (l?.id === old[i]?.id && l?.main === old[i]?.main && l?.alt === old[i]?.alt && l?.fog === old[i]?.fog ? old[i] : l)));
    onEvents?.(events, hud);
  }, [onEvents]);

  useEffect(() => { scheduleOnRN(report, [], toHud(initial), null); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { scheduleOnUI(() => { 'worklet'; game.value.viewWidth = viewWidth; }); }, [viewWidth, game]);

  useFrameCallback(({ timeSincePreviousFrame }) => {
    'worklet';
    const s = game.value;
    if (s.phase !== 'playing') return;
    const events = advance(s, (timeSincePreviousFrame ?? 16) / 1000);
    frame.value += 1;
    if (s.outfit !== outfit.value) {
      outfit.value = s.outfit;
      pop.value = 0.55;
      pop.value = calm ? 1 : withSpring(1, { damping: 16, stiffness: 420 });
    }
    if (events.length === 0) return;
    let spawned = false;
    for (const e of events) {
      if (e === 'spawn') spawned = true;
      if (e === 'place') {
        fade.value = { from: fade.value.to, to: Math.floor(s.passed / WORLD.curtainsPerPlace) % PLACES.length };
        fadeT.value = 0;
        fadeT.value = withTiming(1, { duration: calm ? 0 : 1800 });
      }
      if (e === 'oops') wobble.value = withSequence(withTiming(1, { duration: 60 }), withTiming(-1, { duration: 90 }), withTiming(0.7, { duration: 90 }), withTiming(-0.4, { duration: 80 }), withTiming(0, { duration: 80 }));
      if (e === 'clear') hop.value = withSequence(withTiming(1, { duration: 110, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 140, easing: Easing.in(Easing.quad) }));
      if (e === 'rainbow') rainbow.value = withSequence(withTiming(1, { duration: calm ? 0 : 420, easing: Easing.out(Easing.cubic) }), withDelay(1000, withTiming(0, { duration: 500 })));
      if (!calm && (e === 'oops' || e === 'rainbow' || e === 'justInTime')) {
        puffKind.value = e === 'oops' ? 1 : 0;
        puff.value = 0;
        puff.value = withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) });
      }
    }
    scheduleOnRN(report, events, toHud(s), spawned ? looksOf(s) : null);
  });

  useImperativeHandle(ref, () => ({
    pause: () => scheduleOnUI(() => {
      'worklet';
      if (game.value.phase !== 'playing') return;
      pause(game.value);
      scheduleOnRN(report, [], toHud(game.value), null);
    }),
    resume: () => scheduleOnUI(() => { 'worklet'; resume(game.value); scheduleOnRN(report, [], toHud(game.value), null); }),
    revive: () => scheduleOnUI(() => { 'worklet'; revive(game.value); scheduleOnRN(report, [], toHud(game.value), null); }),
    restart: () => {
      const next = seed ?? newSeed();
      scheduleOnUI(() => {
        'worklet';
        game.value = createGame({ seed: next, viewWidth, mode, easy, theme });
        outfit.value = game.value.outfit;
        rainbow.value = 0;
        fade.value = { from: fade.value.to, to: 0 };
        fadeT.value = 0;
        fadeT.value = withTiming(1, { duration: 300 });
        frame.value += 1;
        scheduleOnRN(report, [], toHud(game.value), looksOf(game.value));
      });
    },
  }), [game, frame, fade, fadeT, outfit, rainbow, viewWidth, mode, easy, seed, theme, report]);

  const down = useCallback(() => scheduleOnUI(() => {
    'worklet';
    const s = game.value;
    const starting = s.phase === 'ready';
    if (tap(s)) scheduleOnRN(report, ['change'], toHud(s), null);
    else if (starting) scheduleOnRN(report, [], toHud(s), null);
  }), [game, report]);

  const w = DUCK_WIDTH * scale;
  const h = w * (DUCK.h / DUCK.w);
  /** A waddle: roll from foot to foot, with a dip each time one lands. */
  const body = useAnimatedStyle(() => {
    void frame.value;
    const step = game.value.waiting ? 0 : (game.value.distance / 34) * Math.PI;
    return {
      transform: [
        { translateY: (-Math.abs(Math.sin(step)) * 3.5 - hop.value * 13) * scale },
        { rotate: `${Math.sin(step) * 4.5 + wobble.value * 13}deg` },
        { scaleX: 1 - hop.value * 0.05 }, { scaleY: 1 + hop.value * 0.07 },
      ],
    };
  });
  const shadow = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 - hop.value * 0.25 }] }));
  const sky = Math.min(width * 0.94, (groundY - top) * 1.3, 560);
  const arc = useAnimatedStyle(() => ({ opacity: Math.min(1, rainbow.value * 1.6), transform: [{ translateY: (1 - rainbow.value) * sky * 0.2 }, { scale: 0.86 + rainbow.value * 0.14 }] }));
  const left = WORLD.duckX * scale - w * 0.5;

  return (
    <View style={StyleSheet.absoluteFill} accessible={mode !== 'demo'} accessibilityRole={mode === 'demo' ? undefined : 'button'} accessibilityLabel="Tap to change outfit"
      pointerEvents={mode === 'demo' ? 'none' : 'auto'} onStartShouldSetResponder={() => true} onResponderGrant={down}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Backdrop fade={fade} t={fadeT} scroll={scroll} width={width} height={height} groundY={groundY} />
        <Animated.View style={[{ position: 'absolute', left: (width - sky) / 2, top: groundY - sky * 0.5 - (groundY - top) * 0.16, transformOrigin: 'bottom' }, arc]}><Rainbow width={sky} /></Animated.View>
        {looks.map((look, i) => <CurtainView key={i} slot={i} look={look} game={game} frame={frame} scale={scale} top={top} groundY={groundY} calm={calm} />)}
        <Ground fade={fade} t={fadeT} scroll={scroll} width={width} height={height} groundY={groundY} scale={scale} />
        <Animated.View style={[{ position: 'absolute', left: left + w * 0.16, top: groundY + 5 * scale, width: w * 0.62, height: 9 * scale, borderRadius: 9 * scale, backgroundColor: C.ink, opacity: 0.2 }, shadow]} />
        <View style={{ position: 'absolute', left, top: groundY + 11 * scale - h, width: w, height: h }}>
          <Foot side={0} game={game} frame={frame} width={w} scale={scale} /><Foot side={1} game={game} frame={frame} width={w} scale={scale} />
          <Animated.View style={[{ width: w, height: h, transformOrigin: 'bottom' }, body]}>
            {([0, 1, 2, 3] as Weather[]).map((o) => <Worn key={o} weather={o} layer="back" outfit={outfit} pop={pop} width={w} />)}
            <DuckBody skin={skin} width={w} />
            {([0, 1, 2, 3] as Weather[]).map((o) => <Worn key={o} weather={o} layer="front" outfit={outfit} pop={pop} width={w} />)}
          </Animated.View>
        </View>
        {!calm && Array.from({ length: PUFFS }, (_, i) => <Puff key={i} index={i} t={puff} kind={puffKind} x={WORLD.duckX * scale} y={groundY - h * 0.35} scale={scale} />)}
      </View>
    </View>
  );
});

function Foot({ side, game, frame, width, scale }: { side: number; game: SharedValue<GameState>; frame: SharedValue<number>; width: number; scale: number }) {
  const style = useAnimatedStyle(() => {
    void frame.value;
    const a = game.value.waiting ? 0 : (game.value.distance / 34) * Math.PI + side * Math.PI;
    return { transform: [{ translateX: Math.cos(a) * 8 * scale }, { translateY: Math.min(0, -Math.sin(a) * 7) * scale }, { rotate: `${Math.sin(a) > 0 ? 14 * Math.sin(a) : 0}deg` }] };
  });
  return <Animated.View style={[{ position: 'absolute', left: width * (side ? 0.52 : 0.34), bottom: 0 }, style]}><DuckFoot width={width * 0.17} /></Animated.View>;
}

const Worn = memo(function Worn({ weather, layer, outfit, pop, width }: { weather: Weather; layer: 'back' | 'front'; outfit: SharedValue<number>; pop: SharedValue<number>; width: number }) {
  const style = useAnimatedStyle(() => ({ opacity: outfit.value === weather ? 1 : 0, transform: [{ scale: outfit.value === weather ? pop.value : 0.5 }] }));
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, transformOrigin: '50% 65%' }, style]}><Outfit weather={weather} layer={layer} width={width} /></Animated.View>;
});

/** Drops, flakes, sparkles or leaves moving through a column. */
const Falling = memo(function Falling({ weather, game, frame, width, height, scale, calm }: {
  weather: Weather; game: SharedValue<GameState>; frame: SharedValue<number>; width: number; height: number; scale: number; calm: boolean;
}) {
  const tile = 120 * scale;
  const rows = Math.ceil(height / tile) + 1;
  const style = useAnimatedStyle(() => {
    void frame.value;
    const t = calm ? 0 : game.value.time;
    const speed = [260, -26, 62, -14][weather] * scale;
    const y = (((t * speed) % tile) + tile) % tile;
    const x = weather === 3 ? Math.sin(t * 5) * 7 * scale : weather === 2 ? Math.sin(t * 2) * 4 * scale : 0;
    return { transform: [{ translateY: y - tile }, { translateX: x }] };
  });
  return <Animated.View style={style}>{Array.from({ length: rows + 1 }, (_, i) => <WeatherTile key={i} weather={weather} width={width} height={tile} />)}</Animated.View>;
});

/** The patch of ground under each weather: puddle, warm light, snowdrift, blown leaves. */
function Patch({ weather, width }: { weather: Weather; width: number }) {
  const g = WEATHER[weather].ground;
  return (
    <Svg width={width} height={width * 0.3} viewBox="0 0 100 30">
      {weather === 2 ? <Path d="M2 27 Q8 8 28 12 Q46 0 64 11 Q88 6 98 27 Z" fill={g} /> : weather === 3
        ? <Path d="M10 22 Q18 14 24 22 Q16 28 10 22 Z M38 24 Q48 14 56 23 Q46 30 38 24 Z M72 21 Q80 13 88 21 Q80 28 72 21 Z" fill={g} /> : <Ellipse cx={50} cy={21} rx={48} ry={8} fill={g} />}
      {weather === 0 ? <Path d="M22 21 Q50 15 78 21" stroke="#DDEAF5" strokeWidth={2.500} strokeLinecap="round" fill="none" /> : null}
    </Svg>
  );
}

/**
 * One reusable curtain. It only ever moves and fades; what it shows changes while it is off
 * screen. Mixed curtains are split down the middle, with both symbols and "or" between them.
 */
const CurtainView = memo(function CurtainView({ slot, look, game, frame, scale, top, groundY, calm }: {
  slot: number; look: Look | null; game: SharedValue<GameState>; frame: SharedValue<number>; scale: number; top: number; groundY: number; calm: boolean;
}) {
  const w = WORLD.curtainWidth * scale;
  const icon = 88 * scale;
  const spill = 9 * scale;
  const colTop = top + icon * 0.5;
  const colHeight = groundY - colTop + 4 * scale;
  const place = useAnimatedStyle(() => {
    void frame.value;
    const c = game.value.curtains.find((q) => q.slot === slot);
    const seen = !!c && c.x * scale < game.value.viewWidth * scale + icon;
    return { opacity: seen ? (c.result === 2 ? 0.45 : 1) : 0, transform: [{ translateX: seen ? c.x * scale : -9999 }] };
  });
  const bob = useAnimatedStyle(() => {
    void frame.value;
    return { transform: [{ translateY: calm ? 0 : Math.sin(game.value.time * 2.4 + slot) * 3 * scale }] };
  });
  const mist = useAnimatedStyle(() => {
    void frame.value;
    const s = game.value;
    const c = s.curtains.find((q) => q.slot === slot);
    if (!c || !c.fog) return { opacity: 0, transform: [{ translateY: 0 }] };
    if (!c.revealed) return { opacity: 1, transform: [{ translateY: 0 }] };
    // Lifts within a sixth of a second of being revealed, so it never eats into the promised time.
    const since = 0.8 + 0.17 * c.taps - secondsTo(s, c);
    const k = Math.max(0, Math.min(1, since / 0.16));
    return { opacity: 1 - k, transform: [{ translateY: -k * 30 * scale }] };
  });
  if (!look) return <Animated.View style={place} />;
  const mixed = look.alt >= 0;
  const kinds: Weather[] = mixed ? [look.main, look.alt as Weather] : [look.main];
  const each = w / kinds.length;
  const small = mixed ? icon * 0.76 : icon;
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: w, height: groundY + 20 * scale }, place]}>
      {/* Drawn a little wider than the rule, so stepping in never looks late. */}
      <View style={{ position: 'absolute', left: -spill, top: colTop, width: w + spill * 2, height: colHeight, flexDirection: 'row' }}>
        {kinds.map((k, i) => {
          const cw = (w + spill * 2) / kinds.length;
          return (
            <View key={i} style={{ width: cw, height: colHeight }}>
              <WeatherSheet weather={k} width={cw} height={colHeight} />
              <View style={{ position: 'absolute', left: cw * 0.1, right: cw * 0.1, top: 4 * scale, bottom: 0, overflow: 'hidden' }}>
                <Falling weather={k} game={game} frame={frame} width={w} height={colHeight} scale={scale} calm={calm} />
              </View>
            </View>
          );
        })}
      </View>
      {kinds.map((k, i) => <View key={i} style={{ position: 'absolute', left: i * each - each * 0.08, top: groundY - each * 0.24 }}><Patch weather={k} width={each * 1.16} /></View>)}
      <Animated.View style={bob}>
        {kinds.map((k, i) => (
          <View key={i} style={{ position: 'absolute', left: mixed ? (i === 0 ? -small * 0.2 : w - small * 0.8) : (w - small) / 2, top: top + (mixed ? (i === 0 ? 0 : small * 0.82) : 0) }}><WeatherIcon weather={k} size={small} /></View>
        ))}
        {mixed ? (
          <View style={{ position: 'absolute', left: i0(w, scale), top: top + small * 0.68, width: 28 * scale, height: 22 * scale, borderRadius: 12 * scale, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' }}>
            <Text allowFontScaling={false} style={{ fontFamily: F.display, fontSize: 15 * scale, lineHeight: 19 * scale, color: C.ink }}>or</Text>
          </View>
        ) : null}
      </Animated.View>
      {look.fog ? <Animated.View style={[{ position: 'absolute', left: -w * 0.28, top: top - 8 * scale }, mist]}><Mist width={w * 1.56} height={groundY - top + 14 * scale} /></Animated.View> : null}
    </Animated.View>
  );
});
const i0 = (w: number, scale: number) => w / 2 - 14 * scale;

function Mist({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 120 300" preserveAspectRatio="none">
      <Path d="M20 14 Q36 0 56 9 Q78 -2 98 14 Q118 26 108 50 Q122 78 110 108 Q122 140 108 170 Q120 200 110 232 Q118 270 100 292 Q60 300 20 292 Q2 268 12 234 Q-2 200 12 170 Q0 138 11 106 Q-2 76 12 48 Q4 26 20 14 Z" fill="#EDE8EC" />
      <Path d="M26 60 Q60 48 94 62 M22 130 Q56 142 98 128 M28 200 Q60 190 92 204 M24 262 Q60 272 96 260" stroke="#CFC6D3" strokeWidth={8} strokeLinecap="round" fill="none" />
      <Path d="M48 84 Q50 70 62 72 Q74 76 68 88 Q60 94 60 102 M60 112 v2" stroke="#8C7B92" strokeWidth={7} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

function Puff({ index, t, kind, x, y, scale }: { index: number; t: SharedValue<number>; kind: SharedValue<number>; x: number; y: number; scale: number }) {
  const angle = (index / PUFFS) * Math.PI * 2 + 0.4;
  const size = (index % 2 ? 9 : 13) * scale;
  const style = useAnimatedStyle(() => {
    const reach = (34 + 46 * t.value * (index % 2 ? 1 : 0.75)) * scale;
    return {
      opacity: t.value >= 1 ? 0 : (1 - t.value) * 0.95,
      backgroundColor: kind.value === 1 ? '#C9D9EA' : index % 2 ? '#F6C24B' : '#FFF8E9',
      transform: [{ translateX: x + Math.cos(angle) * reach - size / 2 }, { translateY: y + Math.sin(angle) * reach + (kind.value === 1 ? t.value * t.value * 40 * scale : 0) - size / 2 }, { rotate: `${t.value * 140}deg` }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size, borderTopLeftRadius: size * 0.6, borderTopRightRadius: size * 0.35, borderBottomRightRadius: size * 0.6, borderBottomLeftRadius: size * 0.4 }, style]} />;
}
