import { useIsFocused, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { activeMissions, dailyWalk, dayKey, DAILY_THEMES } from '../engine/meta';
import type { Weather } from '../engine/types';
import { GameView } from '../game/GameView';
import { useApp } from '../state/AppState';
import { Duck, WeatherIcon, Rainbow } from '../ui/Art';
import { Button, IconButton } from '../ui/kit';
import { ButtonCount } from '../ui/Page';
import { C, F } from '../ui/theme';

const TILT = [-5, 3, -3, 4, -2, 4, -4];

/** Hand-lettered: every letter leans its own way. */
function Lettering({ word, size }: { word: string; size: number }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {[...word].map((l, i) => (
        <Text key={i} allowFontScaling={false} style={{ fontFamily: F.display, fontSize: size, lineHeight: size * 1.22, color: C.paper, transform: [{ rotate: `${TILT[i % 7]}deg` }, { translateY: (i % 2 ? 0.04 : -0.03) * size }], textShadowColor: C.ink, textShadowOffset: { width: size * 0.025, height: size * 0.07 }, textShadowRadius: 1 }}>{l}</Text>
      ))}
    </View>
  );
}

export default function Home() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const focused = useIsFocused();
  const { progress, settings, calm } = useApp();
  const [day] = useState(() => dayKey(new Date()));
  const { theme } = dailyWalk(day);
  const size = Math.min(width * 0.2, height * 0.098, 124);
  const titleTop = insets.top + 62;
  const best = settings.easy ? progress.easyBest : progress.best;
  const roomy = height > 640;
  const today = progress.daily.day === day && progress.daily.paid;
  const waiting = activeMissions(progress).length;
  return (
    <View style={{ flex: 1 }}>
      {/* The world only runs while this screen is showing. */}
      {focused ? <GameView key={progress.skin} mode="demo" skin={progress.skin} calm={calm} ground={roomy ? 0.63 : 0.58} top={titleTop + size * 2.25} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: '#BFE0E2' }]} />}
      <View style={[s.top, { paddingTop: insets.top + 12 }]}>
        <ButtonCount value={progress.coins} />
        <IconButton icon="gear" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: titleTop, alignItems: 'center' }} accessible accessibilityRole="header" accessibilityLabel="Weather Waddle">
        <Lettering word="Weather" size={size} /><View style={{ marginTop: -size * 0.24 }}><Lettering word="Waddle" size={size} /></View>
      </View>
      <View style={[s.bottom, { paddingBottom: insets.bottom + 18 }]}>
        <View style={s.menu}>
          <Button big kind="primary" label="Play" detail={best > 0 ? `Best ${best.toLocaleString()}` : undefined} onPress={() => router.push(progress.tutorialDone ? '/play' : '/tutorial')} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Button style={{ flex: 1 }} label="Today" detail={roomy ? (today ? 'Walked' : DAILY_THEMES[theme]) : undefined} icon={roomy ? <WeatherIcon weather={theme as Weather} size={40} /> : undefined} onPress={() => router.push(progress.tutorialDone ? '/play?today=1' : '/tutorial')} />
            <Button style={{ flex: 1 }} label="Friends" detail={roomy ? `${progress.unlocked.length} of 8` : undefined} icon={roomy ? <View style={{ height: 40, justifyContent: 'flex-end', overflow: 'hidden' }}><Duck skin={progress.skin} width={46} /></View> : undefined} onPress={() => router.push('/friends')} />
            <Button style={{ flex: 1 }} label="Album" detail={roomy ? (waiting ? `${waiting} goals` : 'All done') : undefined} icon={roomy ? <View style={{ height: 40, justifyContent: 'center' }}><Rainbow width={52} /></View> : undefined} onPress={() => router.push('/album')} />
          </View>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, alignItems: 'center' },
  menu: { width: '100%', maxWidth: 460, gap: 12 },
});
