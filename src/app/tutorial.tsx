import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OUTFIT_SOUNDS } from '../audio/sounds';
import { LESSONS } from '../engine/config';
import type { GameEvent } from '../engine/types';
import { EMPTY_HUD, GameView, type Hud } from '../game/GameView';
import { LINE_HEIGHT, Pegs, useHudScale, WashingLine } from '../game/Hud';
import { useApp } from '../state/AppState';
import { Cups, Rainbow } from '../ui/Art';
import { Button, Card, Toggle } from '../ui/kit';
import { C, text } from '../ui/theme';
import { EASY_DETAIL } from './settings';

/** Learn by doing: five real curtains. Puddle waits at each one until dressed for it. */
const TIPS = [
  { title: 'Here comes rain', body: 'Tap once for the umbrella.' },
  { title: 'Now some sun', body: 'Tap once for the sun hat.' },
  { title: 'Rain, then sun: a rainbow!', body: 'Wind is next. The kite is two taps away.' },
  { title: 'Snow or rain?', body: 'Either one works, but rain before sun makes a rainbow.' },
  { title: 'Watch the washing line', body: 'It shows what is coming. Sun hat next!' },
];

export default function Tutorial() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { progress, settings, setSettings, getProgress, setProgress, calm, play, buzz } = useApp();
  const [hud, setHud] = useState<Hud>(EMPTY_HUD);

  const onEvents = useCallback((events: GameEvent[], h: Hud) => {
    setHud(h);
    if (events.includes('change')) { play(OUTFIT_SOUNDS[h.outfit]); buzz('light'); }
    if (events.includes('rainbow')) { play('rainbow'); buzz('success'); } else if (events.includes('clear')) play('clear');
    if (events.includes('done')) { play('best'); buzz('success'); }
  }, [play, buzz]);
  const go = () => { setProgress({ ...getProgress(), tutorialDone: true }); router.replace('/play'); };
  const k = useHudScale();
  const step = Math.min(hud.passed, LESSONS.length - 1);
  const tip = TIPS[step];
  const next = hud.forecast[0];
  const dressed = !!next && (next.main === hud.outfit || next.alt === hud.outfit);

  return (
    <View style={{ flex: 1 }}>
      <GameView mode="tutorial" skin={progress.skin} calm={calm} top={insets.top + 70 + LINE_HEIGHT * k + 100} onEvents={onEvents} />
      <View pointerEvents="box-none" style={[s.top, { paddingTop: insets.top + 10 }]}>
        <View style={s.steps} accessible accessibilityLabel={`Step ${step + 1} of ${LESSONS.length}`}>
          {LESSONS.map((_, i) => <View key={i} style={[s.step, i < hud.passed && { backgroundColor: C.good }, i === hud.passed && { backgroundColor: C.gold, height: 16 }]} />)}
        </View>
        {hud.phase !== 'done' && <Button label="Skip" onPress={go} style={{ minWidth: 92 }} />}
      </View>
      {hud.phase !== 'done' ? (
        <>
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 70 }}>
            <WashingLine forecast={hud.forecast} calm={calm} />
            <Animated.View key={hud.phase === 'ready' ? 'hello' : step} entering={calm ? undefined : FadeInUp.duration(200)} style={{ alignItems: 'center', paddingHorizontal: 16 }} accessibilityLiveRegion="polite">
              <View style={s.tip}>
                <Text maxFontSizeMultiplier={1.2} style={[text.title, { fontSize: 23, textAlign: 'center' }]}>{hud.phase === 'ready' ? 'Meet Puddle' : tip.title}</Text>
                <Text maxFontSizeMultiplier={1.2} style={[text.body, { textAlign: 'center', lineHeight: 21 }]}>{hud.phase === 'ready' ? 'Puddle walks. You choose the clothes. Tap anywhere to begin.' : dressed && step !== 3 ? 'Lovely. Here we go!' : tip.body}</Text>
              </View>
            </Animated.View>
          </View>
          <View pointerEvents="none" style={[s.bottom, { bottom: insets.bottom + 12 }]}><Pegs hud={hud} hint={hud.phase === 'playing' && !dressed} /></View>
        </>
      ) : (
        <Animated.View entering={FadeIn.duration(200)} style={s.overlay}>
          <Card style={{ width: '100%', maxWidth: 400, gap: 12 }}>
            <Text accessibilityRole="header" style={[text.title, { textAlign: 'center' }]}>Ready for any weather</Text>
            <View style={s.row}><Rainbow width={64} /><Text style={[text.body, s.grow]}><Text style={text.strong}>Rain, then sun</Text> makes a rainbow worth 50.</Text></View>
            <View style={s.row}><View style={{ width: 64 }}><Cups left={2} size={19} /></View><Text style={[text.body, s.grow]}><Text style={text.strong}>A mix-up costs a cup of cocoa.</Text> Twelve right in a row pours one back.</Text></View>
            <Toggle label="Easy mode" detail={EASY_DETAIL} value={settings.easy} onChange={(easy) => setSettings({ ...settings, easy })} />
            <Button big kind="primary" label="Play" onPress={go} />
          </Card>
        </Animated.View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  steps: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: C.paper, height: 44, paddingHorizontal: 14, borderRadius: 18 },
  step: { width: 16, height: 10, borderRadius: 6, backgroundColor: C.line },
  tip: { width: '100%', maxWidth: 460, backgroundColor: C.paper, borderTopLeftRadius: 26, borderTopRightRadius: 18, borderBottomRightRadius: 28, borderBottomLeftRadius: 20, paddingHorizontal: 14, paddingVertical: 10 },
  bottom: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: '#43324A99', alignItems: 'center', justifyContent: 'center', padding: 20 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  grow: { flex: 1 },
});
