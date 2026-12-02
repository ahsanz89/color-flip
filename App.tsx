import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { create, dailySeed, pause, resume, step, tap, State } from './src/engine/game';
import { COLORS, COLOR_NAMES, SYMBOLS, W } from './src/engine/config';
import { applyRun, buySkin, MISSIONS, SKINS } from './src/engine/meta';
import { asyncKV, DEFAULT_PROGRESS, DEFAULT_SETTINGS, load, Progress, save, Settings } from './src/storage/storage';

type Screen = 'home' | 'tutorial' | 'game' | 'settings' | 'shop';
const C = { bg: '#0F1226', panel: '#1C2142', text: '#EEF1FF', muted: '#A4ABD0', accent: '#4DA3FF' };

function Btn({ label, onPress, ghost }: { label: string; onPress: () => void; ghost?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.btn, ghost && s.ghost, pressed && { opacity: 0.7 }]}>
      <Text style={[s.btnText, ghost && { color: C.text }]}>{label}</Text>
    </Pressable>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [daily, setDaily] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [progress, setProgress] = useState<Progress>(DEFAULT_PROGRESS);
  const [ready, setReady] = useState(false);
  useEffect(() => { (async () => {
    setSettings(await load(asyncKV, 'cf.settings', DEFAULT_SETTINGS)); setProgress(await load(asyncKV, 'cf.progress', DEFAULT_PROGRESS)); setReady(true);
  })(); }, []);
  const updP = useCallback((p: Progress) => { setProgress(p); save(asyncKV, 'cf.progress', p); }, []);
  const updS = (v: Settings) => { setSettings(v); save(asyncKV, 'cf.settings', v); };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (screen === 'home' || screen === 'game') return screen === 'game'; setScreen('home'); return true; });
    return () => sub.remove();
  }, [screen]);
  const play = (d: boolean) => { setDaily(d); setScreen(progress.tutorialDone ? 'game' : 'tutorial'); };
  const dk = dailySeed(new Date()); const db = (progress as any).dailyBest?.[dk];
  if (!ready) return <View style={s.root} />;
  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="light-content" />
      {screen === 'home' && (
        <View style={s.center}>
          <Text style={s.title}>COLOR FLIP</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>{COLORS.map((c, i) => <Text key={c} style={{ color: c, fontSize: 28 }}>{SYMBOLS[i]}</Text>)}</View>
          <Text style={s.best}>Best {progress.best}  ·  Coins {progress.coins}</Text>
          <Btn label="Play" onPress={() => play(false)} />
          <Btn ghost label={`Daily challenge${db != null ? ` (${db})` : ''}`} onPress={() => play(true)} />
          <Btn ghost label="Orb rings" onPress={() => setScreen('shop')} />
          <Btn ghost label="Settings" onPress={() => setScreen('settings')} />
          {MISSIONS.map((m) => <Text key={m.id} style={s.muted}>{(progress.missions[m.id] ?? 0) >= m.target ? '✓ ' : '○ '}{m.label}</Text>)}
        </View>
      )}
      {screen === 'tutorial' && (
        <View style={s.center}>
          <Text style={s.title}>How to play</Text>
          <Text style={s.body}>Colour bars slide down toward your orb.</Text>
          <Text style={s.body}>Tap to cycle your orb's colour. When a bar reaches the orb, the part under it must match your colour.</Text>
          <Text style={s.body}>Every colour has its own shape: ● ■ ▲ ◆. Rings flip your colour, so watch out!</Text>
          <Btn label="Got it, play!" onPress={() => { updP({ ...progress, tutorialDone: true }); setScreen('game'); }} />
        </View>
      )}
      {screen === 'settings' && (
        <View style={s.center}>
          <Text style={s.title}>Settings</Text>
          {(['sound', 'music', 'haptics', 'reduceEffects'] as const).map((k) => (
            <Btn key={k} ghost label={`${{ sound: 'Sound', music: 'Music', haptics: 'Haptics', reduceEffects: 'Reduce effects' }[k]}: ${settings[k] ? 'On' : 'Off'}`} onPress={() => updS({ ...settings, [k]: !settings[k] })} />
          ))}
          <Btn label="Back" onPress={() => setScreen('home')} />
        </View>
      )}
      {screen === 'shop' && (
        <View style={s.center}>
          <Text style={s.title}>Orb rings</Text><Text style={s.best}>Coins {progress.coins}</Text>
          {SKINS.map((k, i) => (
            <Btn key={k.name} ghost={progress.skin !== i} label={`${k.name} ${progress.unlocked.includes(i) ? (progress.skin === i ? '(equipped)' : '(owned)') : `- ${k.cost} coins`}`}
              onPress={() => { const p = buySkin(progress, i); if (p) updP(p); }} />
          ))}
          <Btn label="Back" onPress={() => setScreen('home')} />
        </View>
      )}
      {screen === 'game' && <Game daily={daily} settings={settings} progress={progress} onFinish={updP} onHome={() => setScreen('home')} />}
    </SafeAreaView>
  );
}

function Game({ daily, settings, progress, onFinish, onHome }: { daily: boolean; settings: Settings; progress: Progress; onFinish: (p: Progress) => void; onHome: () => void }) {
  const { width, height } = useWindowDimensions();
  const k = width / W.width;
  const seed = () => (daily ? dailySeed(new Date()) : (Date.now() & 0xffffff));
  const ref = useRef<State>(create(seed()));
  const reported = useRef(false);
  const progRef = useRef(progress); progRef.current = progress;
  const [, tick] = useState(0);
  const hap = useCallback((st: Haptics.ImpactFeedbackStyle) => { if (settings.haptics) Haptics.impactAsync(st).catch(() => {}); }, [settings.haptics]);

  useEffect(() => {
    let raf = 0; let last = Date.now();
    const loop = () => {
      const now = Date.now(); const dt = (now - last) / 1000; last = now; const g = ref.current;
      const ev = step(g, dt);
      if (ev.passed) hap(Haptics.ImpactFeedbackStyle.Light);
      if (ev.died) {
        hap(Haptics.ImpactFeedbackStyle.Heavy);
        if (!reported.current) { reported.current = true; onFinish(applyRun(progRef.current, { score: g.score, rows: g.rowsPassed, daily, dailyKey: dailySeed(new Date()) })); }
      }
      tick((t) => (t + 1) % 1e6); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const a = AppState.addEventListener('change', (st) => { if (st !== 'active') pause(ref.current); });
    const b = BackHandler.addEventListener('hardwareBackPress', () => { const g = ref.current; if (g.phase === 'playing') pause(g); else if (g.phase === 'paused') resume(g); else onHome(); return true; });
    return () => { cancelAnimationFrame(raf); a.remove(); b.remove(); };
  }, [hap, onFinish, onHome, daily]);

  const g = ref.current;
  const restart = () => { ref.current = create(seed()); reported.current = false; tap(ref.current); };
  const ring = SKINS[progress.skin]?.ring ?? '#fff';
  const bottom = (y: number) => y * k * 1.0; // world y (from bottom) to px
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Pressable style={{ flex: 1, overflow: 'hidden' }} onPressIn={() => { if (tap(g)) hap(Haptics.ImpactFeedbackStyle.Light); }} accessibilityLabel={`Tap to change colour. Current: ${COLOR_NAMES[g.colorIdx]}`}>
        {g.rows.map((r) => r.y < height / k + 40 && (
          <View key={r.id} style={{ position: 'absolute', left: 0, width, bottom: bottom(r.y - W.rowH), height: W.rowH * k, overflow: 'hidden' }}>
            {[-1, 0, 1, 2, 3, 4].map((n) => {
              const c = r.pattern[((n % 4) + 4) % 4];
              return (
                <View key={n} style={{ position: 'absolute', left: (r.offset + n * W.segW) * k, width: W.segW * k - 3, height: '100%', backgroundColor: COLORS[c], borderRadius: 8, alignItems: 'center', justifyContent: 'center', opacity: r.y - W.orbY < W.lockDistance ? 1 : 0.85 }}>
                  <Text style={{ color: 'rgba(0,0,0,0.45)', fontSize: 18 * k, fontWeight: '900' }}>{SYMBOLS[c]}</Text>
                </View>
              );
            })}
          </View>
        ))}
        {g.pickups.map((p) => <View key={p.id} style={{ position: 'absolute', left: width / 2 - 12 * k, bottom: bottom(p.y) - 12 * k, width: 24 * k, height: 24 * k, borderRadius: 99, borderWidth: 4, borderColor: '#fff', opacity: 0.8 }} />)}
        <View style={{ position: 'absolute', left: width / 2 - (W.orbR + 4) * k, bottom: bottom(W.orbY) - (W.orbR + 4) * k, width: (W.orbR + 4) * 2 * k, height: (W.orbR + 4) * 2 * k, borderRadius: 99, borderWidth: 3, borderColor: ring, backgroundColor: COLORS[g.colorIdx], alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: 'rgba(0,0,0,0.55)', fontSize: 16 * k, fontWeight: '900' }}>{SYMBOLS[g.colorIdx]}</Text>
        </View>
        <View style={s.hud} pointerEvents="none">
          <Text style={s.score}>{g.score}</Text>{daily && <Text style={s.muted}>Daily challenge</Text>}
          {g.phase === 'ready' && <Text style={s.hint}>Tap to start · tap again to change colour</Text>}
        </View>
      </Pressable>
      {g.phase === 'playing' && <Pressable style={s.pause} accessibilityLabel="Pause" onPress={() => pause(g)}><Text style={s.btnText}>II</Text></Pressable>}
      {g.phase === 'paused' && <View style={s.overlay}><Text style={s.title}>Paused</Text><Btn label="Resume" onPress={() => resume(g)} /><Btn ghost label="Restart" onPress={restart} /><Btn ghost label="Home" onPress={onHome} /></View>}
      {g.phase === 'over' && (
        <View style={s.overlay}>
          <Text style={s.title}>Game over</Text><Text style={s.score}>{g.score}</Text>
          <Text style={s.best}>{daily ? 'Daily result' : g.score >= progress.best && g.score > 0 ? 'New best!' : `Best ${progress.best}`}</Text>
          <Btn label="Retry" onPress={restart} /><Btn ghost label="Home" onPress={onHome} />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { color: C.text, fontSize: 38, fontWeight: '900', letterSpacing: 2 },
  best: { color: '#FFC145', fontSize: 16, fontWeight: '700' }, muted: { color: C.muted, fontSize: 14 },
  body: { color: C.text, fontSize: 16, textAlign: 'center', maxWidth: 320 },
  btn: { backgroundColor: C.accent, minWidth: 240, minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  ghost: { backgroundColor: C.panel }, btnText: { color: '#06122a', fontSize: 18, fontWeight: '800' },
  hud: { position: 'absolute', top: 24, left: 0, right: 0, alignItems: 'center' }, score: { color: C.text, fontSize: 56, fontWeight: '900' },
  hint: { color: C.muted, fontSize: 16, marginTop: 8 },
  pause: { position: 'absolute', top: 16, right: 16, width: 48, height: 48, borderRadius: 24, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: '#0F1226e8', alignItems: 'center', justifyContent: 'center', gap: 12 },
});
