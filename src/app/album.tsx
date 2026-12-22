import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { PLACES, WORLD } from '../engine/config';
import { activeMissions, MISSIONS } from '../engine/meta';
import type { Weather } from '../engine/types';
import { useApp } from '../state/AppState';
import { ButtonArt, Duck } from '../ui/Art';
import { Bar, Card } from '../ui/kit';
import { ButtonCount, Page } from '../ui/Page';
import { C, SCENES, text } from '../ui/theme';

export default function Album() {
  const { progress } = useApp();
  const goals = activeMissions(progress);
  const done = MISSIONS.filter((m) => (progress.missions[m.id] ?? 0) >= m.target).length;
  return (
    <Page title="Album" place={2} right={<ButtonCount value={progress.coins} />}>
      <Card style={{ gap: 14 }}>
        <Text accessibilityRole="header" style={[text.title, { fontSize: 24 }]}>Goals</Text>
        {goals.length === 0 ? <Text style={text.body}>You have met every goal. What a walker!</Text> : goals.map((m) => (
          <View key={m.id} style={{ gap: 6 }}>
            <View style={s.row}><Text style={[text.strong, { flex: 1 }]}>{m.label}</Text><Text style={text.strong}>{m.reward}</Text><ButtonArt size={20} /></View>
            <Bar value={progress.missions[m.id] ?? 0} target={m.target} />
            <Text style={[text.body, s.small]}>{(progress.missions[m.id] ?? 0).toLocaleString()} of {m.target.toLocaleString()} in one walk</Text>
          </View>
        ))}
        <Text style={[text.body, s.small]}>{done} of {MISSIONS.length} met. Days walked: {progress.dailyDays}.</Text>
      </Card>
      <Card style={{ gap: 12 }}>
        <Text accessibilityRole="header" style={[text.title, { fontSize: 24 }]}>Postcards</Text>
        <View style={s.cards}>
          {PLACES.map((name, i) => {
            const got = progress.places > i;
            const sc = SCENES[i];
            return (
              <View key={name} style={[s.card, { transform: [{ rotate: `${i % 2 ? 1.500 : -1.500}deg` }] }]} accessible accessibilityLabel={got ? name : `${name}, not reached yet`}>
                <View style={s.photo}>
                  {got ? (
                    <><LinearGradient colors={sc.sky} style={StyleSheet.absoluteFill} />
                      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 140 90" preserveAspectRatio="xMidYMax slice"><Path d="M0 52 Q30 26 66 46 Q104 22 140 46 V90 H0 Z" fill={sc.mid} /><Path d="M0 66 Q40 50 80 64 Q116 54 140 64 V90 H0 Z" fill={sc.near} /><Path d="M0 78 Q70 70 140 78 V90 H0 Z" fill={sc.ground} /></Svg>
                      <Duck skin={progress.skin} outfit={(i % 4) as Weather} width={62} /></>
                  ) : <Text style={[text.title, { color: C.off, fontSize: 40, lineHeight: 50, alignSelf: 'center', marginBottom: 18 }]}>?</Text>}
                </View>
                <Text style={[text.strong, { fontSize: 14, textAlign: 'center' }]}>{name}</Text>
                {got ? null : <Text style={[text.body, s.small, { textAlign: 'center' }]}>{i === 0 ? 'Take a walk' : `Walk ${i * WORLD.curtainsPerPlace} curtains`}</Text>}
              </View>
            );
          })}
        </View>
      </Card>
    </Page>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  small: { fontSize: 14, lineHeight: 19 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  card: { flexBasis: 120, flexGrow: 1, maxWidth: 180, backgroundColor: C.white, borderRadius: 6, borderWidth: 1, borderColor: C.line, padding: 8, gap: 5 },
  photo: { height: 92, backgroundColor: C.paperDim, borderRadius: 4, overflow: 'hidden', justifyContent: 'flex-end', alignItems: 'center' },
});
