import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import React from 'react';
import { Text } from 'react-native';
import { openPrivacyPolicy } from '../privacy';
import { useApp } from '../state/AppState';
import { Button, Card, Toggle } from '../ui/kit';
import { Page } from '../ui/Page';
import { text } from '../ui/theme';

export const EASY_DETAIL = 'Slower, with no mist. The next peg says "tap". Cocoa never runs out, and the walk ends after 60 curtains.';

export default function Settings() {
  const { settings, setSettings } = useApp();
  const router = useRouter();
  const set = (k: keyof typeof settings) => (v: boolean) => setSettings({ ...settings, [k]: v });
  return (
    <Page title="Settings" place={3}>
      <Card>
        <Toggle label="Easy mode" detail={EASY_DETAIL} value={settings.easy} onChange={set('easy')} />
        <Toggle label="Sound" detail="Outfits, quacks and chimes" value={settings.sound} onChange={set('sound')} />
        <Toggle label="Music" detail="The waddling tune" value={settings.music} onChange={set('music')} />
        <Toggle label="Vibration" detail="A small buzz on taps and mix-ups" value={settings.haptics} onChange={set('haptics')} />
        <Toggle label="Fewer effects" detail="Still weather, no splashes, quicker changes" value={settings.reduceEffects} onChange={set('reduceEffects')} />
      </Card>
      <Button label="Play the tutorial again" onPress={() => router.push('/tutorial')} />
      <Button label="Privacy policy" onPress={openPrivacyPolicy} />
      <Card><Text style={text.body}>{Constants.expoConfig?.name} {Constants.expoConfig?.version}. Plays offline. No ads, no account, and nothing is sent to us.</Text></Card>
    </Page>
  );
}
