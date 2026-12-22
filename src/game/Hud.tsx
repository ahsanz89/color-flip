import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft, LinearTransition, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { OUTFIT_NAMES, WEATHER_NAMES, tapsBetween } from '../engine/config';
import type { Weather } from '../engine/types';
import { OutfitIcon, WeatherIcon } from '../ui/Art';
import { C, F, SHAPE } from '../ui/theme';
import type { Forecast, Hud } from './GameView';

/** Height of the washing line, so the world can start under it. */
export const LINE_HEIGHT = 76;
/** Tablets get a bigger forecast and pegs. */
export function useHudScale() {
  const { width, height } = useWindowDimensions();
  return width >= 700 && height >= 1000 ? 1.5 : 1;
}
/** Of the outfits that would do, the one worth pointing at: rain first, as sun may follow. */
function advice(c: Forecast, worn: Weather): Weather {
  if (c.alt < 0 || c.main === 0) return c.main;
  if (c.alt === 0) return 0;
  return tapsBetween(worn, c.main) <= tapsBetween(worn, c.alt) ? c.main : c.alt as Weather;
}

/** The forecast: the next four curtains, pegged to a washing line. The nearest is biggest. */
export function WashingLine({ forecast, calm }: { forecast: Forecast[]; calm: boolean }) {
  const { width } = useWindowDimensions();
  const k = useHudScale();
  return (
    <View pointerEvents="none" style={{ height: LINE_HEIGHT * k, alignItems: 'center' }} accessible
      accessibilityLabel={`Coming up: ${forecast.map((c) => (c.alt < 0 ? WEATHER_NAMES[c.main] : `${WEATHER_NAMES[c.main]} or ${WEATHER_NAMES[c.alt]}`)).join(', ')}`}>
      <Svg style={{ position: 'absolute', left: 0, top: 0 }} width={width} height={24} viewBox="0 0 100 24" preserveAspectRatio="none"><Path d="M-1 2 Q50 22 101 2" stroke="#FFF8E9" strokeWidth={3} vectorEffect="non-scaling-stroke" fill="none" /></Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, transform: [{ scale: k }], transformOrigin: 'top' }}>
        {forecast.map((c, i) => (
          <Animated.View key={c.id} layout={calm ? undefined : LinearTransition.duration(180)} entering={calm ? undefined : FadeInRight.duration(180)} exiting={calm ? undefined : FadeOutLeft.duration(140)} style={{ paddingTop: [4, 8, 8, 4][i] }}>
            <View style={[s.card, i === 0 && s.next, { transform: [{ rotate: `${c.id % 2 ? -2.500 : 2.500}deg` }] }]}>
              {c.alt < 0 ? <WeatherIcon weather={c.main} size={i === 0 ? 48 : 38} /> : (
                <View style={{ width: i === 0 ? 62 : 52, height: i === 0 ? 48 : 38 }}>
                  <View style={{ position: 'absolute', left: 0, top: 0 }}><WeatherIcon weather={c.main} size={i === 0 ? 34 : 28} /></View>
                  <View style={{ position: 'absolute', right: 0, bottom: 0 }}><WeatherIcon weather={c.alt as Weather} size={i === 0 ? 34 : 28} /></View>
                </View>
              )}
            </View>
            <View style={s.pin} />
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

/** The four outfits on their pegs. Each tap moves one along, and after the kite comes the umbrella again. */
export function Pegs({ hud, hint }: { hud: Hud; hint: boolean }) {
  const { width, height } = useWindowDimensions();
  const cell = Math.min((width - 36) / 4, Math.max(82, Math.min(128, height * 0.1)));
  const next = hud.forecast[0];
  return (
    <View pointerEvents="none" style={{ width: cell * 4 + 12, paddingTop: 12 }} accessible accessibilityLiveRegion="polite" accessibilityLabel={`Wearing: ${OUTFIT_NAMES[hud.outfit]}`}>
      <View style={s.rail} />
      <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
        {([0, 1, 2, 3] as Weather[]).map((o) => <Peg key={o} outfit={o} size={cell} on={hud.outfit === o} wanted={hint && !!next && next.main !== hud.outfit && next.alt !== hud.outfit && advice(next, hud.outfit) === o} />)}
      </View>
    </View>
  );
}
function Peg({ outfit, size, on, wanted }: { outfit: Weather; size: number; on: boolean; wanted: boolean }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: withSpring(on ? -5 : 0, { damping: 20, stiffness: 360 }) }, { scale: withSpring(on ? 1.06 : 0.9, { damping: 20, stiffness: 360 }) }] }), [on]);
  const inner = size - 8;
  return (
    <Animated.View style={[{ width: size, alignItems: 'center' }, style]}>
      <View style={s.knob} />
      <View style={[s.tag, { width: inner, height: inner * 0.9, backgroundColor: on ? C.paper : '#FFF8E9A8', borderColor: on ? C.ink : wanted ? C.gold : 'transparent' }]}>
        <OutfitIcon weather={outfit} size={inner * 0.64} />
        <View style={s.mini}><WeatherIcon weather={outfit} size={inner * 0.34} /></View>
        {wanted ? <View style={s.hint}><Text allowFontScaling={false} style={{ fontFamily: F.display, fontSize: 13, lineHeight: 17, color: C.ink }}>tap</Text></View> : null}
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  card: { ...SHAPE.icon, borderRadius: 14, backgroundColor: C.paper, padding: 5, marginTop: 5 },
  next: { borderWidth: 3, borderColor: C.rose, padding: 3 },
  pin: { position: 'absolute', top: 2, alignSelf: 'center', width: 7, height: 15, borderRadius: 3, backgroundColor: C.wood, marginTop: 3 },
  rail: { position: 'absolute', left: 0, right: 0, top: 8, height: 10, borderRadius: 6, backgroundColor: C.wood, borderBottomWidth: 3, borderColor: C.woodDark },
  knob: { width: 14, height: 14, borderRadius: 7, backgroundColor: C.woodDark, marginBottom: -5, zIndex: 1 },
  tag: { borderTopLeftRadius: 20, borderTopRightRadius: 16, borderBottomRightRadius: 22, borderBottomLeftRadius: 17, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  mini: { position: 'absolute', right: 3, bottom: 2 },
  hint: { position: 'absolute', top: -9, left: -3, backgroundColor: C.gold, paddingHorizontal: 8, borderRadius: 10 },
});
