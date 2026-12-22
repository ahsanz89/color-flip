import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { chooseSkin, SKINS } from '../engine/meta';
import type { Weather } from '../engine/types';
import { useApp } from '../state/AppState';
import { ButtonArt, Duck } from '../ui/Art';
import { Button } from '../ui/kit';
import { ButtonCount, Page } from '../ui/Page';
import { C, SHAPE, text } from '../ui/theme';

export default function Friends() {
  const { progress, getProgress, setProgress, play, buzz } = useApp();
  const [short, setShort] = useState(-1);
  const pick = (i: number) => {
    const next = chooseSkin(getProgress(), i);
    if (!next) { setShort(i); return; }
    setShort(-1);
    if (next.unlocked.length > progress.unlocked.length) { play('best'); buzz('success'); }
    setProgress(next);
  };
  return (
    <Page title="Friends" place={1} right={<ButtonCount value={progress.coins} />}>
      <View style={s.grid}>
        {SKINS.map((k, i) => {
          const owned = progress.unlocked.includes(i);
          const on = progress.skin === i;
          return (
            <View key={k.name} style={[s.cell, on && { borderColor: C.primary }]}>
              <Duck skin={i} outfit={(i % 4) as Weather} width={96} />
              <Text style={[text.title, { fontSize: 22 }]}>{k.name}</Text>
              {owned ? <Button style={{ alignSelf: 'stretch' }} kind={on ? 'primary' : 'soft'} label={on ? 'Walking' : 'Choose'} onPress={() => pick(i)} />
                : <Button style={{ alignSelf: 'stretch' }} kind="soft" label={`Get: ${k.cost}`} onPress={() => pick(i)} />}
              {short === i ? <View style={s.short} accessibilityLiveRegion="polite"><ButtonArt size={18} /><Text style={[text.body, { fontSize: 14 }]}>{k.cost - progress.coins} more to go</Text></View> : null}
            </View>
          );
        })}
      </View>
      <Text style={[text.body, s.note]}>You get a button for every curtain you dress right for, and five for a rainbow.</Text>
    </Page>
  );
}
const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { ...SHAPE.card, flexBasis: '45%', flexGrow: 1, alignItems: 'center', gap: 6, backgroundColor: C.paper, padding: 12, borderWidth: 4, borderColor: C.paper },
  short: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  note: { ...SHAPE.button, backgroundColor: C.paper, padding: 14, textAlign: 'center', overflow: 'hidden' },
});
