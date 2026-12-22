import { LinearGradient } from 'expo-linear-gradient';
import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { SCENES } from './theme';

/** Which place is showing: fades from one to the other as t goes 0 to 1. */
export interface SceneFade { from: number; to: number }

function Place({ index, fade, t, children }: { index: number; fade: SharedValue<SceneFade>; t: SharedValue<number>; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => {
    const { from, to } = fade.value;
    // The upper of the two does the fading first; the old place must end invisible, as its trees stand taller than the new hills.
    if (index === to) return { opacity: to > from ? Math.min(1, t.value * 2) : 1 };
    if (index === from) return { opacity: to > from ? Math.min(1, 2 - t.value * 2) : 1 - t.value };
    return { opacity: 0 };
  });
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

/* Hills tile every 480 units: each path starts and ends at the same height. */
const FAR = 'M0 92 Q50 34 116 66 Q160 88 206 52 Q262 10 324 58 Q362 90 396 104 Q446 132 480 92 V240 H0 Z';
const MID = 'M0 116 Q44 88 92 104 Q150 128 204 92 Q264 58 322 100 Q350 122 384 136 Q418 155 480 116 V240 H0 Z';
const NEAR = 'M0 150 Q70 118 142 142 Q214 166 288 134 Q360 110 410 150 Q436 170 480 150 V240 H0 Z';
/** Dry-brush marks: broken strokes a little lighter or darker than the hill under them. */
const FAR_DABS = 'M40 76 Q66 56 94 62 M58 88 Q84 76 104 80 M226 52 Q256 32 288 44 M238 68 Q270 54 304 66 M344 90 Q360 96 380 104';
const MID_DABS = 'M22 118 Q50 104 78 112 M110 128 Q140 128 164 122 M220 98 Q258 78 294 96 M236 114 Q268 100 300 112 M330 122 Q350 128 372 138';
const NEAR_DABS = 'M30 152 Q70 138 108 146 M170 164 Q210 166 240 156 M300 146 Q340 132 378 140 M320 162 Q356 152 392 160 M60 172 Q110 164 150 172 M424 172 Q444 176 462 170';

const Tree = ({ x, y, s, a, b }: { x: number; y: number; s: number; a: string; b: string }) => (
  <G transform={`translate(${x} ${y}) scale(${s})`}>
    <Path d="M-3 0 L-2 -26 H3 L4 0 Z" fill="#8A5F45" /><Path d="M-20 -30 Q-24 -52 -6 -58 Q8 -66 18 -50 Q28 -34 14 -24 Q-6 -16 -20 -30 Z" fill={a} /><Path d="M-14 -42 Q-8 -54 4 -54 M-10 -32 Q-2 -40 8 -40" stroke={b} strokeWidth={4} strokeLinecap="round" fill="none" />
  </G>
);
const DECOR: React.ReactNode[] = [
  <G key="meadow">
    <Tree x={96} y={150} s={1.1} a="#5F9A66" b="#8FC088" /><Tree x={122} y={156} s={0.75} a="#6FAA6E" b="#A3CF98" /><Tree x={372} y={134} s={1} a="#5F9A66" b="#8FC088" />
    <Path d="M236 148 V126 L252 112 L268 126 V148 Z" fill="#F7E3BE" /><Path d="M231 128 L252 108 L273 128 L267 129 L252 116 L237 129 Z" fill="#D9655A" /><Rect x={247} y={134} width={10} height={14} rx={3} fill="#8A5F45" />
    <G fill="#FFF8E9">{[20, 44, 170, 192, 306, 330, 432, 456].map((x, i) => <Circle key={x} cx={x} cy={172 + (i % 3) * 6} r={3} />)}</G><G fill="#E98B87">{[32, 182, 318, 444].map((x, i) => <Circle key={x} cx={x} cy={180 + (i % 2) * 5} r={3} />)}</G>
  </G>,
  <G key="bay">
    <G fill="none" stroke="#FFF8E9" strokeWidth={3} strokeLinecap="round" opacity={0.7}><Path d="M20 126 Q30 121 40 126 T60 126 M230 104 Q240 99 250 104 T270 104 M380 124 Q390 119 400 124 T420 124" /></G>
    <Path d="M150 116 H190 Q186 128 170 128 Q154 128 150 116 Z" fill="#D9655A" /><Path d="M168 114 V78 L190 110 Z" fill="#FFF8E9" /><Path d="M165 114 V88 L150 110 Z" fill="#F4AE62" />
    {[[60, '#D9655A'], [92, '#3F8F92'], [340, '#F4AE62']].map(([x, c]) => <G key={x} transform={`translate(${x} 152)`}><Rect x={-12} y={-26} width={24} height={26} fill="#FFF8E9" /><Path d="M-7 -26 V0 M0 -26 V0 M7 -26 V0" stroke={c as string} strokeWidth={3} /><Path d="M-16 -24 L0 -40 L16 -24 Z" fill={c as string} /></G>)}
    <G fill="#E0BF85">{[30, 150, 230, 290, 420].map((x, i) => <Ellipse key={x} cx={x} cy={176 + (i % 2) * 7} rx={7} ry={3} />)}</G>
  </G>,
  <G key="lane">
    <Tree x={70} y={152} s={1.1} a="#D9793F" b="#F2A65E" /><Tree x={352} y={134} s={1.2} a="#C95F3B" b="#EE955A" /><Tree x={384} y={142} s={0.8} a="#E0A03F" b="#F6CC74" />
    <Path d="M214 160 Q212 132 236 130 Q260 132 258 160 Z" fill="#EBC26A" /><Path d="M218 146 Q236 140 254 146 M216 154 Q236 148 257 154" stroke="#C99640" strokeWidth={3} fill="none" />
    {[[140, 172, 1], [168, 178, 0.75], [300, 170, 0.9], [440, 174, 1]].map(([x, y, s]) => <G key={x} transform={`translate(${x} ${y}) scale(${s})`}><Ellipse rx={15} ry={12} fill="#E8843C" /><Path d="M-6 -10 Q-10 0 -6 10 M6 -10 Q10 0 6 10" stroke="#BF5E26" strokeWidth={2.500} fill="none" /><Path d="M-1 -11 Q0 -19 6 -19 L4 -11 Z" fill="#6E7F3F" /></G>)}
  </G>,
  <G key="hill">
    {[0, 1, 2, 3].map((r) => <G key={r} stroke={r % 2 ? '#A48FCB' : '#C0AFE0'} strokeWidth={5} strokeLinecap="round">{Array.from({ length: 24 }, (_, i) => <Path key={i} d={`M${6 + i * 20 + (r % 2) * 10} ${188 - r * 9 + Math.sin((i / 24) * Math.PI * 4) * 6} v-6`} />)}</G>)}
    <Path d="M250 142 L254 92 H272 L276 142 Z" fill="#FBF0DA" /><Path d="M250 94 Q263 74 276 94 Z" fill="#D9655A" /><G stroke="#8A5F45" strokeWidth={4} strokeLinecap="round"><Path d="M263 90 L238 66 M263 90 L288 66 M263 90 L240 116 M263 90 L286 116" /></G><Rect x={258} y={122} width={10} height={16} rx={4} fill="#8A5F45" />
    <Tree x={110} y={148} s={0.9} a="#7E9C78" b="#A9C49C" /><Tree x={404} y={140} s={1} a="#7E9C78" b="#A9C49C" />
  </G>,
  <G key="lake">
    <Path d="M0 176 Q120 158 240 170 Q360 182 480 176 V240 H0 Z" fill="#6F86B4" /><G stroke="#C9D3EA" strokeWidth={3} strokeLinecap="round" opacity={0.75}><Path d="M60 184 H96 M210 180 H262 M226 189 H250 M380 188 H412" /></G>
    <G stroke="#263154" strokeWidth={3.500} strokeLinecap="round">{[24, 34, 46, 316, 328, 340, 446].map((x, i) => <Path key={x} d={`M${x} 184 L${x + (i % 2 ? 3 : -2)} ${146 - (i % 3) * 6}`} />)}</G><G fill="#8A5F45">{[24, 46, 328, 446].map((x, i) => <Ellipse key={x} cx={x + (i % 2 ? 0 : -1)} cy={148 - (i % 2) * 6} rx={3.500} ry={8} />)}</G>
    <Path d="M120 146 V128 L134 116 L148 128 V146 Z" fill="#2B3560" /><Rect x={129} y={130} width={10} height={9} rx={2} fill="#F9D77E" />
  </G>,
];

const Hills = memo(function Hills({ d, dabs, fill, tile, copies, decor }: { d: string; dabs: string; fill: string; tile: number; copies: number; decor?: React.ReactNode }) {
  return (
    <Svg width={tile * copies} height={tile / 2} viewBox={`0 0 ${480 * copies} 240`}>
      {Array.from({ length: copies }, (_, i) => (
        <G key={i} transform={`translate(${i * 480} 0)`}>
          <Path d={d} fill={fill} stroke={fill} strokeWidth={1.5} /><Path d={dabs} stroke="#FFFDF7" strokeWidth={7} strokeLinecap="round" opacity={0.15} fill="none" /><Path d={dabs} stroke="#FFFDF7" strokeWidth={4} strokeLinecap="round" opacity={0.14} fill="none" transform="translate(16 13) scale(0.98 1)" />
          <Path d={d} fill="#43324A" opacity={0.05} transform="translate(0 34)" /><Path d={d} fill="#43324A" opacity={0.05} transform="translate(0 72)" />
          {decor}
        </G>
      ))}
    </Svg>
  );
});

function Layer({ scroll, speed, tile, width, bottom, children }: { scroll: SharedValue<number>; speed: number; tile: number; width: number; bottom: number; children: React.ReactNode }) {
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: -((scroll.value * speed) % tile) }] }));
  return <Animated.View style={[{ position: 'absolute', left: 0, bottom, width, height: tile / 2 }, move]}>{children}</Animated.View>;
}

const SkyCloud = ({ width, tone }: { width: number; tone: string }) => (
  <Svg width={width} height={width * 0.42} viewBox="0 0 120 50"><Path d="M12 40 Q0 32 14 26 Q18 10 38 16 Q52 0 70 14 Q92 8 94 24 Q116 22 110 38 Q90 46 60 43 Q30 47 12 40 Z" fill={tone} /><Path d="M28 24 Q36 18 44 22 M62 18 Q72 14 80 20" stroke="#FFFDF7" strokeWidth={4} strokeLinecap="round" opacity={0.6} fill="none" /></Svg>
);

/** The painted world behind every screen. `scroll` is in pixels; nearer hills move faster. */
export function Backdrop({ fade, t, scroll, width, height, groundY }: {
  fade: SharedValue<SceneFade>; t: SharedValue<number>; scroll: SharedValue<number>; width: number; height: number; groundY: number;
}) {
  const tile = Math.max(480, Math.min(width, groundY) * 1.05);
  const copies = Math.ceil(width / tile) + 1;
  const base = height - groundY;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {SCENES.map((s, i) => (
        <Place key={i} index={i} fade={fade} t={t}>
          <LinearGradient colors={s.sky} locations={[0, groundY / height]} style={StyleSheet.absoluteFill} />
          {i === 4 ? <Moon width={width} height={groundY} /> : (
            <><View style={{ position: 'absolute', left: width * 0.04, top: groundY * 0.4, opacity: 0.7 }}><SkyCloud width={width * 0.3} tone="#FFF8E9" /></View>
              <View style={{ position: 'absolute', right: -width * 0.05, top: groundY * 0.24, opacity: 0.55 }}><SkyCloud width={width * 0.36} tone="#FFF8E9" /></View></>
          )}
        </Place>
      ))}
      <Layer scroll={scroll} speed={0.08} tile={tile} width={tile * copies} bottom={base + tile * 0.07}>
        {SCENES.map((s, i) => <Place key={i} index={i} fade={fade} t={t}><Hills d={FAR} dabs={FAR_DABS} fill={s.far} tile={tile} copies={copies} /></Place>)}
      </Layer>
      <Layer scroll={scroll} speed={0.18} tile={tile} width={tile * copies} bottom={base + tile * 0.02}>
        {SCENES.map((s, i) => <Place key={i} index={i} fade={fade} t={t}><Hills d={MID} dabs={MID_DABS} fill={s.mid} tile={tile} copies={copies} /></Place>)}
      </Layer>
      <Layer scroll={scroll} speed={0.34} tile={tile} width={tile * copies} bottom={base - tile * 0.07}>
        {SCENES.map((s, i) => <Place key={i} index={i} fade={fade} t={t}><Hills d={NEAR} dabs={NEAR_DABS} fill={s.near} tile={tile} copies={copies} decor={DECOR[i]} /></Place>)}
      </Layer>
    </View>
  );
}

function Moon({ width, height }: { width: number; height: number }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      {Array.from({ length: 22 }, (_, i) => <View key={i} style={{ position: 'absolute', left: ((i * 37.7) % 100) / 100 * width, top: ((i * 23.3) % 58) / 100 * height, width: 3 + (i % 3), height: 3 + (i % 3), borderRadius: 3, backgroundColor: '#FFF3C6', opacity: 0.8 }} />)}
      <View style={{ position: 'absolute', right: width * 0.1, top: height * 0.24 }}>
        <Svg width={width * 0.22} height={width * 0.22} viewBox="0 0 60 60"><Circle cx={30} cy={30} r={27} fill="#FBE9B7" /><Circle cx={22} cy={24} r={5} fill="#EBD08F" /><Circle cx={38} cy={36} r={7} fill="#EBD08F" /><Circle cx={36} cy={17} r={3} fill="#EBD08F" /></Svg>
      </View>
    </View>
  );
}

/** Flowers (shells in the bay, leaves in the lane) along the front. */
const BLOOMS = [[34, 72, 4], [46, 78, 3], [104, 92, 4], [132, 74, 3.500], [186, 62, 3], [194, 70, 4]];
const TUFTS = 'M0 16 Q14 6 28 13 Q36 2 40 12 Q44 0 50 13 Q72 6 94 14 Q118 5 138 13 Q144 1 148 12 Q154 3 158 14 Q178 6 200 16 V26 H0 Z';
/** The near ground with the path the duckling walks on. It covers the feet of the weather. */
export function Ground({ fade, t, scroll, height, width, groundY, scale }: {
  fade: SharedValue<SceneFade>; t: SharedValue<number>; scroll: SharedValue<number>; height: number; width: number; groundY: number; scale: number;
}) {
  const tile = 200 * scale;
  const copies = Math.ceil(width / tile) + 1;
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: -(scroll.value % tile) }] }));
  const tall = height - groundY + 24 * scale;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: groundY - 24 * scale, height: tall, overflow: 'hidden' }}>
      {SCENES.map((s, i) => (
        <Place key={i} index={i} fade={fade} t={t}>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 22 * scale, backgroundColor: s.ground }} />
          <Animated.View style={[{ width: tile * copies }, move]}>
            <Svg width={tile * copies} height={110 * scale} viewBox={`0 0 ${200 * copies} 110`}>
              {Array.from({ length: copies }, (_, k) => (
                <G key={k} transform={`translate(${k * 200} 0)`}>
                  <Path d={TUFTS} fill={s.ground} stroke={s.ground} strokeWidth={1} /><Path d="M0 27 Q50 21 100 26 Q150 31 200 27 V45 Q150 50 100 45 Q50 40 0 45 Z" fill={s.path} stroke={s.path} strokeWidth={1} />
                  <G stroke="#43324A" strokeWidth={3} strokeLinecap="round" opacity={0.14}><Path d="M24 34 H40 M88 38 H98 M140 33 H162" /></G>
                  <Path d="M18 58 Q40 53 64 58 M110 66 Q136 60 160 66 M50 82 Q70 78 92 83 M150 92 Q170 88 190 92" stroke="#FFFDF7" strokeWidth={5} strokeLinecap="round" opacity={0.17} fill="none" /><Path d="M80 56 q4 -9 8 0 M172 78 q4 -9 8 0 M22 92 q4 -9 8 0" stroke={s.tuft} strokeWidth={3.500} strokeLinecap="round" fill="none" />
                  {BLOOMS.map(([x, y, r], j) => <G key={x} transform={`translate(${x} ${y})`}><Path d="M0 0 V9" stroke={s.tuft} strokeWidth={2.500} strokeLinecap="round" /><Circle r={r} fill={s.bloom[j % 2]} /><Circle r={r * 0.4} fill={s.bloom[1 - (j % 2)]} /></G>)}
                </G>
              ))}
            </Svg>
          </Animated.View>
        </Place>
      ))}
    </View>
  );
}
