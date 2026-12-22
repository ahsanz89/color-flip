import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OUTFIT_SOUNDS } from '../audio/sounds';
import { PLACES, WORLD } from '../engine/config';
import { activeMissions, DAILY_MIN, DAILY_THEMES, dailyWalk, dayKey, settleRun, type RunResult, type Settled } from '../engine/meta';
import type { GameEvent } from '../engine/types';
import { EMPTY_HUD, GameView, type GameHandle, type Hud } from '../game/GameView';
import { LINE_HEIGHT, Pegs, useHudScale, WashingLine } from '../game/Hud';
import { useApp } from '../state/AppState';
import { ButtonArt, Cups, Duck } from '../ui/Art';
import { Bar, Button, Card, IconButton } from '../ui/kit';
import { C, F, SHAPE, text } from '../ui/theme';

interface Outcome { run: RunResult; finished: boolean; newBest: boolean; best: number; completed: Settled['completed']; postcards: string[]; dailyBonus: number }
const toRun = (h: Hud): RunResult => ({
  score: h.score, buttons: h.buttons, cleared: h.cleared, passed: h.passed, rainbows: h.rainbows, justInTimes: h.justInTimes, bestStreak: h.bestStreak,
});

export default function Play() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { today } = useLocalSearchParams<{ today?: string }>();
  const { progress, settings, getProgress, setProgress, calm, play, buzz, setHush } = useApp();
  // Fixed when the screen opens, so a walk over midnight still counts for the day it began.
  const [day] = useState(() => (today ? dayKey(new Date()) : undefined));
  const daily = day ? dailyWalk(day) : undefined;
  const [easy] = useState(settings.easy);
  const game = useRef<GameHandle>(null);
  const [hud, setHud] = useState<Hud>(EMPTY_HUD);
  const [note, setNote] = useState<{ id: number; text: string } | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [count, setCount] = useState(0);
  /** What this walk has already paid out, in case it gets a second chance. */
  const banked = useRef<RunResult | null>(null);
  const earned = useRef<Pick<Outcome, 'completed' | 'postcards' | 'dailyBonus' | 'newBest'>>({ completed: [], postcards: [], dailyBonus: 0, newBest: false });
  const last = useRef<Hud>(EMPTY_HUD);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const k = useHudScale();
  const { height } = useWindowDimensions();
  const top = insets.top + 66 * (k > 1 ? 1.25 : 1) + LINE_HEIGHT * k;
  const say = useCallback((t: string) => setNote({ id: Date.now(), text: t }), []);

  const bank = useCallback((h: Hud) => {
    const run = toRun(h);
    const r = settleRun(getProgress(), run, { easy, day, banked: banked.current });
    setProgress(r.progress); // saved before the results appear, so closing the app loses nothing
    banked.current = run;
    const e = earned.current;
    earned.current = { completed: [...e.completed, ...r.completed], postcards: [...e.postcards, ...r.postcards], dailyBonus: e.dailyBonus + r.dailyBonus, newBest: e.newBest || r.newBest };
    return { run, best: r.best };
  }, [getProgress, setProgress, easy, day]);

  const finish = useCallback((h: Hud, finished: boolean) => {
    const done = { ...bank(h), finished, ...earned.current };
    timer.current = setTimeout(() => {
      setOutcome(done);
      const great = finished || done.newBest || done.completed.length > 0;
      play(great ? 'best' : 'rest');
      if (great) buzz('success');
    }, 700);
  }, [bank, play, buzz]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const onEvents = useCallback((events: GameEvent[], h: Hud) => {
    last.current = h;
    setHud(h);
    const has = (e: GameEvent) => events.includes(e);
    if (has('change')) { play(OUTFIT_SOUNDS[h.outfit]); buzz('light'); }
    if (has('oops')) { play('oops'); buzz('heavy'); if (h.phase === 'playing') say(h.cocoa === 1 && !easy ? 'Last cup of cocoa!' : 'Oops! Keep waddling'); }
    if (has('rainbow')) { play('rainbow'); buzz('success'); say(`Rainbow! +${50 * h.mult}`); }
    else if (has('justInTime')) { play('late'); say('Just in time!'); }
    else if (has('clear')) play('clear');
    if (has('streak')) say(`${h.streak} in a row: ×${h.mult}`);
    if (has('refill')) { play('refill'); say('A fresh cup of cocoa!'); }
    if (has('place')) { play('place'); say(PLACES[Math.floor(h.passed / WORLD.curtainsPerPlace) % PLACES.length]); }
    if (has('over')) finish(h, false);
    if (has('done')) finish(h, true);
  }, [play, buzz, say, finish, easy]);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 1100);
    return () => clearTimeout(t);
  }, [note]);
  useEffect(() => { setHush(hud.phase === 'paused' && count === 0); return () => setHush(false); }, [hud.phase, count, setHush]);

  // "3, 2, 1" before play continues, so nobody resumes straight into the weather.
  useEffect(() => {
    if (count === 0) return;
    play('count');
    const t = setTimeout(() => {
      if (count === 1) game.current?.resume();
      setCount(count - 1);
    }, 600);
    return () => clearTimeout(t);
  }, [count, play]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') return;
      setCount(0);
      game.current?.pause();
    });
    return () => sub.remove();
  }, []);

  /** Leaving in the middle still keeps what was earned. */
  const keep = useCallback(() => { if (last.current.phase === 'paused' && last.current.passed > 0) bank(last.current); }, [bank]);
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (last.current.phase !== 'playing') { keep(); return false; } // default: leave
      game.current?.pause();
      return true;
    });
    return () => sub.remove();
  }, [keep]));

  const restart = () => {
    keep();
    if (timer.current) clearTimeout(timer.current);
    banked.current = null;
    earned.current = { completed: [], postcards: [], dailyBonus: 0, newBest: false };
    setOutcome(null);
    setCount(0);
    setNote(null);
    game.current?.restart();
  };
  const home = () => { keep(); if (router.canGoBack()) router.back(); else router.replace('/'); };
  const next = hud.forecast[0];

  return (
    <View style={{ flex: 1 }}>
      <GameView ref={game} mode="walk" easy={easy} seed={daily?.seed} theme={daily?.theme} skin={progress.skin} calm={calm} top={top} onEvents={onEvents} />

      <View pointerEvents="box-none" style={[s.hud, { paddingTop: insets.top + 10 }]}>
        <View pointerEvents="none" style={[s.pill, { width: 112 }]}><Cups left={hud.cocoa} size={26} /></View>
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center' }}>
          <Text allowFontScaling={false} accessibilityLabel={`Score ${hud.score}`} style={[s.score, k > 1 && { fontSize: 54, lineHeight: 64 }]}>{hud.score.toLocaleString()}</Text>
          {hud.mult > 1 ? <Text allowFontScaling={false} style={[s.mult, k > 1 && { top: 58, fontSize: 17 }]}>×{hud.mult}</Text> : null}
        </View>
        <View style={{ width: 112, alignItems: 'flex-end' }}>{hud.phase === 'playing' ? <IconButton icon="pause" label="Pause" onPress={() => game.current?.pause()} /> : null}</View>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + (k > 1 ? 80 : 64) }}><WashingLine forecast={hud.forecast} calm={calm} /></View>

      {!outcome && (
        <View pointerEvents="none" style={[s.bottom, { bottom: insets.bottom + 12 }]}>
          <View style={{ height: 40, justifyContent: 'center' }}>
            {note ? <Animated.Text key={note.id} entering={calm ? undefined : ZoomIn.duration(140)} exiting={FadeOut.duration(160)} allowFontScaling={false} style={s.note}>{note.text}</Animated.Text> : null}
          </View>
          <Pegs hud={hud} hint={easy && !!next} />
        </View>
      )}

      {hud.phase === 'ready' && (
        <View pointerEvents="none" style={s.middle}>
          <View style={s.ready}>
            <Text maxFontSizeMultiplier={1.2} style={[text.title, { textAlign: 'center' }]}>{daily ? `Today: ${DAILY_THEMES[daily.theme].toLowerCase()}` : 'Tap to set off'}</Text>
            <Text maxFontSizeMultiplier={1.2} style={[text.body, { textAlign: 'center' }]}>{daily ? `The same walk for everyone. Pass ${DAILY_MIN} curtains for 25 extra buttons. Tap to set off.` : 'Tap to change outfit. The line shows what is coming.'}</Text>
          </View>
        </View>
      )}
      {count > 0 && <View pointerEvents="none" style={s.middle}><Animated.Text key={count} entering={ZoomIn.duration(180)} style={s.count}>{count}</Animated.Text></View>}

      {hud.phase === 'paused' && count === 0 && (
        <Animated.View entering={FadeIn.duration(120)} style={s.overlay}>
          <Card style={s.sheet}>
            <View style={{ alignItems: 'center' }}><Duck skin={progress.skin} outfit={hud.outfit} width={96} /></View>
            <Text accessibilityRole="header" style={[text.title, { textAlign: 'center' }]}>Taking a breather</Text>
            <Button kind="primary" big label="Resume" onPress={() => setCount(3)} />
            <Button kind="soft" label="Start over" onPress={restart} />
            <Button kind="soft" label="Home" onPress={home} />
          </Card>
        </Animated.View>
      )}

      {outcome && (
        <Animated.View entering={FadeIn.duration(160)} style={s.overlay}>
          <Animated.View entering={calm ? undefined : FadeInDown.duration(260)} style={{ width: '100%', alignItems: 'center', maxHeight: '100%' }}>
            <Card style={[s.sheet, { flexShrink: 1, padding: 0 }]}>
              <ScrollView showsVerticalScrollIndicator={false} bounces={false} contentContainerStyle={{ padding: 18, gap: 10 }}>
                <Results outcome={outcome} daily={!!daily} easy={easy} />
                <Button kind="primary" big={height > 640} label="Walk again" onPress={restart} />
                {!outcome.finished && hud.revives < 1 && (
                  <Button kind="action" label="Two more cups" detail="One second chance per walk" onPress={() => { setOutcome(null); game.current?.revive(); setCount(3); }} />
                )}
                <Button kind="soft" label="Home" onPress={home} />
              </ScrollView>
            </Card>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

function Results({ outcome, daily, easy }: { outcome: Outcome; daily: boolean; easy: boolean }) {
  const { progress } = useApp();
  const { run, finished, newBest, completed, best, postcards, dailyBonus } = outcome;
  const reward = completed.reduce((n, m) => n + m.reward, 0) + dailyBonus;
  const next = activeMissions(progress)[0];
  const extras = [
    ...(dailyBonus ? [{ id: 'day', label: "Today's walk", reward: dailyBonus }] : []),
    ...completed.map((m) => ({ id: m.id, label: m.label, reward: m.reward })),
  ];
  const { height } = useWindowDimensions();
  const where = daily ? "today's best" : easy ? 'Easy best' : 'best';
  return (
    <View style={{ gap: 8 }}>
      <View style={{ alignItems: 'center' }}>
        <Text style={[text.title, { fontSize: 24 }]}>{finished ? 'You walked it all!' : 'Home for a nap'}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
          <Duck skin={progress.skin} outfit={2} width={height > 640 ? 74 : 54} />
          <Text accessibilityRole="header" accessibilityLabel={`Score ${run.score}`} maxFontSizeMultiplier={1.2} style={{ fontFamily: F.display, fontSize: 58, lineHeight: 72, color: C.ink }}>{run.score.toLocaleString()}</Text>
        </View>
        <Text style={[text.strong, { color: newBest ? '#A84A33' : C.inkSoft }]}>{newBest ? (daily ? 'New best for today!' : easy ? 'New Easy best!' : 'New best!') : `${where[0].toUpperCase()}${where.slice(1)}: ${best.toLocaleString()}`}</Text>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        <Stat n={run.cleared} label="dressed right" /><Stat n={run.rainbows} label={run.rainbows === 1 ? 'rainbow' : 'rainbows'} /><Stat n={run.buttons + reward} label="buttons" />
      </View>
      {postcards.length > 0 && <View style={[s.done, { backgroundColor: '#FBE3A6' }]}><Text style={[text.strong, { flex: 1 }]}>New postcard{postcards.length > 1 ? 's' : ''}: {postcards.join(', ')}</Text></View>}
      {/* One by name; more become one line so the buttons stay on small screens. */}
      {(extras.length <= 1 ? extras : [{ id: 'all', label: `${extras.length} goals met`, reward }]).map((m) => (
        <View key={m.id} style={s.done}><Text style={[text.strong, { flex: 1 }]}>{m.label}</Text><Text style={text.strong}>+{m.reward}</Text><ButtonArt size={18} /></View>
      ))}
      {next && extras.length === 0 ? (
        <View style={{ gap: 5 }}>
          <Text style={[text.body, { fontSize: 14 }]}>Next goal: {next.label.toLowerCase()} ({(progress.missions[next.id] ?? 0).toLocaleString()} of {next.target.toLocaleString()})</Text>
          <Bar value={progress.missions[next.id] ?? 0} target={next.target} />
        </View>
      ) : null}
    </View>
  );
}
const Stat = ({ n, label }: { n: number; label: string }) => (
  <View style={{ alignItems: 'center' }} accessible accessibilityLabel={`${n} ${label}`}>
    <Text style={{ fontFamily: F.display, fontSize: 24, color: C.ink }}>{n}</Text>
    <Text style={[text.body, { fontSize: 13, lineHeight: 17 }]}>{label}</Text>
  </View>
);

const s = StyleSheet.create({
  hud: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'flex-start' },
  pill: { ...SHAPE.icon, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper },
  score: { fontFamily: F.display, fontSize: 38, lineHeight: 46, color: C.paper, textShadowColor: C.ink, textShadowOffset: { width: 1, height: 3 }, textShadowRadius: 1 },
  mult: { position: 'absolute', top: 40, fontFamily: F.bold, fontSize: 14, color: C.ink, backgroundColor: C.gold, paddingHorizontal: 10, paddingVertical: 1, borderRadius: 9, overflow: 'hidden' },
  bottom: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  note: { fontFamily: F.display, fontSize: 21, lineHeight: 28, color: C.ink, backgroundColor: C.paper, paddingHorizontal: 16, paddingVertical: 4, borderRadius: 16, overflow: 'hidden' },
  middle: { position: 'absolute', left: 0, right: 0, top: '30%', alignItems: 'center', paddingHorizontal: 28 },
  ready: { ...SHAPE.card, backgroundColor: C.paper, padding: 18, width: '100%', maxWidth: 380, gap: 4 },
  count: { fontFamily: F.display, fontSize: 110, lineHeight: 134, color: C.paper, textShadowColor: C.ink, textShadowOffset: { width: 2, height: 6 }, textShadowRadius: 1 },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: '#43324A99', alignItems: 'center', justifyContent: 'center', padding: 18 },
  sheet: { width: '100%', maxWidth: 400, gap: 12 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#CFE6CB', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 9 },
});
