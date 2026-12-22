import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ButtonArt } from './Art';
import { Backdrop, Ground, type SceneFade } from './Backdrop';
import { IconButton } from './kit';
import { C, F, SHAPE, text } from './theme';

export function ButtonCount({ value }: { value: number }) {
  return (
    <View style={s.count} accessible accessibilityLabel={`${value} buttons`}>
      <ButtonArt size={26} /><Text allowFontScaling={false} style={{ fontFamily: F.bold, fontSize: 18, color: C.ink }}>{value.toLocaleString()}</Text>
    </View>
  );
}

/** Menu pages: a still painting of one place, with the page's cards over it. */
export function Page({ title, place = 0, right, children }: { title: string; place?: number; right?: React.ReactNode; children: React.ReactNode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const fade = useSharedValue<SceneFade>({ from: place, to: place });
  const t = useSharedValue(1);
  const scroll = useSharedValue(120);
  const groundY = height * 0.8;
  return (
    <View style={{ flex: 1 }}>
      <Backdrop fade={fade} t={t} scroll={scroll} width={width} height={height} groundY={groundY} />
      <Ground fade={fade} t={t} scroll={scroll} width={width} height={height} groundY={groundY} scale={Math.min(width / 360, 1.8)} />
      <View style={[s.bar, { paddingTop: insets.top + 12 }]}>
        <IconButton icon="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={[text.title, { flex: 1 }]}>{title}</Text>
        {right}
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 18, paddingTop: 6, paddingBottom: insets.bottom + 28, gap: 14, width: '100%', maxWidth: 600, alignSelf: 'center' }}>{children}</ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  count: { ...SHAPE.icon, flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, paddingHorizontal: 13, backgroundColor: C.paper },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingBottom: 10, width: '100%', maxWidth: 600, alignSelf: 'center' },
});
