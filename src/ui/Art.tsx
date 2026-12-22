import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { SKINS } from '../engine/meta';
import type { Weather } from '../engine/types';
import { C, WEATHER } from './theme';

const INK = C.ink;

/* ---------- The duckling. Drawn on a 160 x 200 sheet, feet at 196, with room for outfits. ---------- */

export const DUCK = { w: 160, h: 200 };

function Extra({ kind, shade }: { kind: string; shade: string }) {
  if (kind === 'flower') return <G transform="translate(62 96)">{[0, 72, 144, 216, 288].map((a) => <Ellipse key={a} cx={0} cy={-7} rx={5} ry={6.5} fill="#FFF8E9" transform={`rotate(${a})`} />)}<Circle r={4} fill={C.gold} /></G>;
  if (kind === 'speckles') return <G fill={shade} opacity={0.75}>{[[44, 150, 4], [58, 172, 3.4], [36, 164, 3], [80, 178, 3.6], [62, 104, 3], [98, 176, 3], [74, 96, 2.6]].map(([x, y, r]) => <Ellipse key={`${x}`} cx={x} cy={y} rx={r} ry={r * 0.8} />)}</G>;
  if (kind === 'collar') return <Path d="M66 136 Q90 150 116 134 L115 143 Q90 158 65 146 Z" fill="#FFF8E9" />;
  if (kind === 'patches') return <G fill="#4A3A45"><Path d="M26 152 Q30 138 46 142 Q56 150 46 160 Q32 166 26 152 Z" /><Path d="M88 172 Q102 164 110 170 Q104 184 92 184 Q84 180 88 172 Z" /><Path d="M62 102 Q66 90 80 90 Q78 104 66 110 Q60 108 62 102 Z" /></G>;
  if (kind === 'curl') return <Path d="M86 90 Q80 72 94 72 Q104 74 98 82 Q94 86 92 81" stroke={shade} strokeWidth={5} strokeLinecap="round" fill="none" />;
  if (kind === 'stars') return <G fill="#FFE9A8">{[[40, 152, 5], [60, 174, 4], [96, 174, 4.6], [70, 98, 3.6]].map(([x, y, r]) => <Path key={x} d={`M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z`} />)}</G>;
  if (kind === 'crown') return <G transform="translate(92 90) rotate(5)"><Path d="M-15 4 L-18 -15 L-8 -6 L0 -19 L8 -6 L18 -15 L15 4 Q0 9 -15 4 Z" fill={C.gold} /><Circle cy={-2} r={3} fill={C.rose} /></G>;
  return null;
}

export function DuckBody({ skin, width }: { skin: number; width: number }) {
  const k = SKINS[skin] ?? SKINS[0];
  return (
    <Svg width={width} height={width * 1.25} viewBox="0 0 160 200">
      <Path d="M20 138 Q34 150 60 134 Q58 118 64 106 Q72 88 92 88 Q118 90 119 116 Q119 128 113 136 Q122 148 116 164 Q106 188 72 189 Q34 188 25 164 Q22 152 20 138 Z" fill={k.body} />
      <Path d="M116 164 Q106 188 72 189 Q34 188 25 164 Q40 178 72 177 Q102 176 116 164 Z" fill={k.shade} opacity={0.75} />
      <Path d="M70 104 Q76 94 90 93 Q82 97 76 107 Z M30 152 Q36 158 46 154 Q40 164 32 160 Z" fill={k.light} opacity={0.9} />
      {k.extra === 'curl' || k.extra === 'crown' ? null : <Path d="M82 90 Q80 78 88 76 Q88 82 95 79 Q98 84 96 90 Z" fill={k.shade} />}
      <Extra kind={k.extra} shade={k.shade} />
      <Path d="M40 148 Q58 138 76 148 Q84 162 66 170 Q48 174 38 160 Q46 160 40 148 Z" fill={k.shade} />
      <Path d="M46 149 Q58 143 70 149 Q60 152 50 158 Z" fill={k.light} opacity={0.55} />
      <Ellipse cx={77} cy={126} rx={6.5} ry={4.5} fill="#EE7F73" opacity={0.55} /><Ellipse cx={113} cy={125} rx={4.5} ry={4} fill="#EE7F73" opacity={0.55} />
      <Path d="M88 123 Q100 114 116 122 Q122 126 116 130 Q102 137 90 130 Q84 126 88 123 Z" fill="#F08A3C" />
      <Path d="M90 126 Q104 131 117 126" stroke="#B95B22" strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Ellipse cx={84} cy={113} rx={5.2} ry={6.6} fill={INK} /><Ellipse cx={108} cy={112} rx={4.8} ry={6.4} fill={INK} />
      <Circle cx={86} cy={110.4} r={1.9} fill="#FFFDF7" /><Circle cx={109.8} cy={109.6} r={1.8} fill="#FFFDF7" />
    </Svg>
  );
}
export function DuckFoot({ width }: { width: number }) {
  return (
    <Svg width={width} height={width * 1.1} viewBox="0 0 30 33">
      <Path d="M12 0 H17 L17.5 18 Q29 22 28 27 Q22 31 18 28 Q14 32 9 28 Q3 30 3 26 Q6 20 12.5 18 Z" fill="#EE8538" /><Path d="M12 0 H14 L14 20 Q8 23 5 27 Q3 28 3 26 Q6 20 12.5 18 Z" fill="#C9632A" opacity={0.6} />
    </Svg>
  );
}

/** Parts drawn behind the duckling. */
const BACK: Record<Weather, React.ReactNode> = {
  0: (
    <G>
      <Path d="M61 158 L73 14" stroke="#7F5035" strokeWidth={5} strokeLinecap="round" />
      <Path d="M8 66 Q10 20 72 12 Q140 14 150 70 Q138 58 126 69 Q112 57 98 68 Q82 56 66 67 Q50 55 36 66 Q22 55 8 66 Z" fill="#E4685E" />
      <Path d="M66 67 Q60 30 72 12 Q104 28 98 68 Q82 56 66 67 Z" fill="#F7E3BE" /><Path d="M36 66 Q34 28 72 12 Q30 14 8 66 Q22 55 36 66 Z" fill="#F7E3BE" opacity={0.95} />
      <Path d="M126 69 Q122 34 90 14 Q138 20 150 70 Q138 58 126 69 Z" fill="#C24C48" />
      <Path d="M24 40 Q36 24 56 18" stroke="#FFFDF7" strokeWidth={4} strokeLinecap="round" opacity={0.5} fill="none" /><Circle cx={73} cy={11} r={5} fill="#7F5035" />
    </G>
  ),
  1: null,
  2: <Path d="M62 138 Q40 140 26 156 L16 146 Q34 126 62 128 Z" fill="#B4473F" />,
  3: (
    <G>
      <Path d="M52 158 Q20 130 34 66" stroke="#8A6A55" strokeWidth={2.4} fill="none" />
      <Path d="M34 4 L62 34 L36 72 L8 38 Z" fill="#E9A03B" /><Path d="M34 4 L62 34 L35 38 Z" fill="#D9605A" /><Path d="M36 72 L8 38 L35 38 Z" fill="#3F8F92" />
      <Path d="M34 4 L36 72 M8 38 L62 34" stroke="#7F5035" strokeWidth={2.4} />
      <Path d="M36 72 Q18 84 26 98 Q32 110 16 118" stroke="#8A6A55" strokeWidth={2.4} fill="none" />
      <Path d="M18 84 L30 88 L20 94 Z M34 104 L22 104 L28 114 Z" fill="#D9605A" />
    </G>
  ),
};
/** Parts worn in front. */
const FRONT: Record<Weather, React.ReactNode> = {
  0: <Path d="M50 152 Q60 146 70 152 Q74 162 62 166 Q52 164 50 152 Z" fill="#000000" opacity={0.12} />,
  1: (
    <G>
      <Path d="M60 98 Q58 60 94 62 Q126 64 122 98 Z" fill="#F3D58C" /><Path d="M60 98 Q59 82 63 75 Q92 88 120 77 Q123 86 122 98 Z" fill="#E4685E" />
      <Path d="M36 102 Q54 86 92 90 Q134 88 148 102 Q134 111 92 108 Q50 112 36 102 Z" fill="#F7E0A0" /><Path d="M36 102 Q60 106 92 102 Q130 104 148 102 Q134 111 92 108 Q50 112 36 102 Z" fill="#D9AE5B" />
      <Path d="M72 109 H96 Q97 121 85 121 Q73 121 72 109 Z M100 109 H121 Q121 120 111 120 Q101 120 100 109 Z M94 109 H102 V112.500 H94 Z" fill="#43324A" /><Path d="M76 112 H82 M104 112 H109" stroke="#FFFDF7" strokeWidth={2.4} strokeLinecap="round" opacity={0.75} />
    </G>
  ),
  2: (
    <G>
      <Path d="M62 134 Q90 150 117 132 Q122 142 114 147 Q90 160 62 147 Q56 140 62 134 Z" fill="#D65A50" /><Path d="M74 139 L72 151 M88 143 L87 154 M102 140 L104 152" stroke="#F7E3BE" strokeWidth={5} />
      <Path d="M64 146 Q74 156 72 178 L56 176 Q58 158 52 148 Z" fill="#D65A50" /><Path d="M55 166 L72 168 M57 174 L56 181 M64 175 L64 182 M71 176 L71 183" stroke="#F7E3BE" strokeWidth={4} />
      <Path d="M62 100 Q62 68 92 68 Q122 70 121 100 Q92 92 62 100 Z" fill="#3F8F92" /><Path d="M68 82 Q92 74 117 83 L120 91 Q92 82 64 91 Z" fill="#F7E3BE" />
      <Path d="M58 98 Q92 86 124 97 Q127 104 122 107 Q92 97 61 108 Q55 104 58 98 Z" fill="#D65A50" /><Circle cx={92} cy={64} r={11} fill="#F7E3BE" /><Path d="M86 60 Q91 55 98 60" stroke="#DCC59D" strokeWidth={3} strokeLinecap="round" fill="none" />
    </G>
  ),
  3: (
    <G>
      <Path d="M63 101 Q92 91 120 100 L119 94 Q92 84 65 94 Z" fill="#7F5035" />
      <Ellipse cx={83} cy={95} rx={12} ry={10} fill="#7F5035" /><Ellipse cx={107} cy={95} rx={11} ry={10} fill="#7F5035" /><Ellipse cx={83} cy={95} rx={8.500} ry={6.800} fill="#A9D3C2" /><Ellipse cx={107} cy={95} rx={7.800} ry={6.800} fill="#A9D3C2" />
      <Path d="M79 93 L84 90 M103 93 L108 90" stroke="#FFFDF7" strokeWidth={2.600} strokeLinecap="round" />
      <Ellipse cx={53} cy={157} rx={7} ry={6} fill="#000000" opacity={0.12} />
    </G>
  ),
};
export function Outfit({ weather, layer, width }: { weather: Weather; layer: 'back' | 'front'; width: number }) {
  return <Svg width={width} height={width * 1.25} viewBox="0 0 160 200">{(layer === 'back' ? BACK : FRONT)[weather]}</Svg>;
}

/** A dressed duckling that stands still, for menus. */
export function Duck({ skin, outfit, width }: { skin: number; outfit?: Weather; width: number }) {
  const abs = { position: 'absolute', left: 0, top: 0 } as const;
  return (
    <View style={{ width, height: width * 1.25 }}>
      {outfit === undefined ? null : <View style={abs}><Outfit weather={outfit} layer="back" width={width} /></View>}
      <View style={{ position: 'absolute', left: width * 0.33, top: width * 1.06 }}><DuckFoot width={width * 0.17} /></View>
      <View style={{ position: 'absolute', left: width * 0.52, top: width * 1.06 }}><DuckFoot width={width * 0.17} /></View>
      <View style={abs}><DuckBody skin={skin} width={width} /></View>
      {outfit === undefined ? null : <View style={abs}><Outfit weather={outfit} layer="front" width={width} /></View>}
    </View>
  );
}

/* ---------- Outfit pictures for the pegs ---------- */
const PEG: Record<Weather, string> = { 0: '0 4 158 158', 1: '34 40 116 90', 2: '36 50 110 134', 3: '-14 0 96 120' };
export function OutfitIcon({ weather, size }: { weather: Weather; size: number }) {
  return (
    <Svg width={size} height={size} viewBox={PEG[weather]}>
      {weather === 0 || weather === 3 ? BACK[weather] : FRONT[weather]}
    </Svg>
  );
}

/* ---------- Weather, each a different outline as well as a different colour ---------- */
const CLOUD = 'M18 62 Q4 58 8 44 Q12 32 26 34 Q30 14 50 16 Q68 14 73 32 Q90 30 93 46 Q94 60 80 63 Q50 68 18 62 Z';
export function WeatherIcon({ weather, size }: { weather: Weather; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {weather === 0 && (
        <G>
          <Path d={CLOUD} fill="#5F7FA6" /><Path d="M18 62 Q4 58 8 46 Q30 58 92 50 Q92 60 80 63 Q50 68 18 62 Z" fill="#48658C" /><Path d="M32 34 Q38 22 50 23" stroke="#A9C2DC" strokeWidth={5} strokeLinecap="round" fill="none" />
          <G fill="#3F78B5">{[[26, 74], [50, 80], [73, 74]].map(([x, y]) => <Path key={x} d={`M${x} ${y - 9} Q${x + 9} ${y + 4} ${x} ${y + 11} Q${x - 9} ${y + 4} ${x} ${y - 9} Z`} />)}</G>
          <Circle cx={39} cy={45} r={3.500} fill="#2B3A55" /><Circle cx={61} cy={45} r={3.500} fill="#2B3A55" /><Path d="M44 54 Q50 50 56 54" stroke="#2B3A55" strokeWidth={3} strokeLinecap="round" fill="none" />
        </G>
      )}
      {weather === 1 && (
        <G>
          <G fill="#EE9A34">{Array.from({ length: 10 }, (_, i) => <Path key={i} d="M44 21 Q50 -1 56 21 Z" transform={`rotate(${i * 36} 50 50)`} />)}</G>
          <Circle cx={50} cy={50} r={29} fill="#F9C846" /><Path d="M24 60 Q50 78 77 58 Q70 79 50 79 Q30 79 24 60 Z" fill="#EFA838" opacity={0.8} /><Path d="M31 38 Q37 28 47 26" stroke="#FFF0B8" strokeWidth={5} strokeLinecap="round" fill="none" />
          <Circle cx={40} cy={48} r={3.800} fill="#7A4A20" /><Circle cx={60} cy={48} r={3.800} fill="#7A4A20" /><Path d="M41 58 Q50 67 59 58" stroke="#7A4A20" strokeWidth={3.400} strokeLinecap="round" fill="none" />
        </G>
      )}
      {weather === 2 && (
        <G>
          <Path d={CLOUD} fill="#FBFCFF" /><Path d="M18 62 Q4 58 8 46 Q30 58 92 50 Q92 60 80 63 Q50 68 18 62 Z" fill="#BFCBE6" /><Path d={CLOUD} fill="none" stroke="#8E9DC4" strokeWidth={2.500} />
          <G stroke="#6F82B8" strokeWidth={3.400} strokeLinecap="round">{[[25, 80], [50, 86], [75, 80]].map(([x, y]) => <Path key={x} d={`M${x - 9} ${y} H${x + 9} M${x - 4.5} ${y - 7.8} L${x + 4.5} ${y + 7.8} M${x + 4.5} ${y - 7.8} L${x - 4.5} ${y + 7.8}`} />)}</G>
          <Path d="M34 45 Q39 50 44 45 M56 45 Q61 50 66 45" stroke="#5A6796" strokeWidth={3.200} strokeLinecap="round" fill="none" /><Path d="M47 53 Q50 56 53 53" stroke="#5A6796" strokeWidth={3} strokeLinecap="round" fill="none" />
        </G>
      )}
      {weather === 3 && (
        <G strokeLinecap="round" fill="none">
          <Path d="M6 38 H58 Q76 36 74 22 Q70 11 59 15 Q52 20 58 27" stroke="#3C8478" strokeWidth={9} /><Path d="M12 57 H80 Q96 58 93 72 Q87 82 77 77 Q72 71 78 66" stroke="#3C8478" strokeWidth={9} /><Path d="M8 75 H46 Q58 77 55 87 Q50 94 43 90" stroke="#3C8478" strokeWidth={9} />
          <Path d="M8 36 H54 M14 55 H74" stroke="#BFE3D5" strokeWidth={3} /><Path d="M26 14 Q38 8 40 18 Q32 26 26 14 Z M80 40 Q92 34 94 44 Q86 52 80 40 Z" fill="#D9863F" />
        </G>
      )}
    </Svg>
  );
}

export function Rainbow({ width }: { width: number }) {
  return (
    <Svg width={width} height={width / 2} viewBox="0 0 200 100" fill="none">
      {['#E27D72', '#F4AE62', '#F6D36B', '#8DBB7A', '#6FB3C4', '#A58CC9'].map((c, i) => <Path key={c} d={`M${8 + i * 9} 100 A${92 - i * 9} ${92 - i * 9} 0 0 1 ${192 - i * 9} 100`} stroke={c} strokeWidth={9.500} />)}
      <Path d="M20 92 A80 80 0 0 1 60 30" stroke="#FFFDF7" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
    </Svg>
  );
}

/** Wooden button: the currency. */
export function ButtonArt({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Circle cx={20} cy={21} r={18} fill="#B95B4F" /><Circle cx={20} cy={19} r={18} fill="#E27D72" /><Circle cx={20} cy={19} r={12.500} fill="none" stroke="#B95B4F" strokeWidth={2.500} />
      <G fill="#7E3A35">{[[16, 15], [24, 15], [16, 23], [24, 23]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={2.500} />)}</G><Path d="M7 14 Q11 6 19 5" stroke="#FFF8E9" strokeWidth={2.500} strokeLinecap="round" fill="none" opacity={0.7} />
    </Svg>
  );
}
/** A cup of cocoa; an empty one is only an outline, so full and empty differ in shape. */
export function Cup({ size, full }: { size: number; full: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M29 18 Q38 17 36 25 Q34 31 27 30" stroke={full ? '#E4685E' : C.off} strokeWidth={3.500} fill="none" />
      <Path d="M5 15 H30 L28 32 Q26 36 21 36 H14 Q9 36 7 32 Z" fill={full ? '#E4685E' : 'none'} stroke={full ? '#E4685E' : C.off} strokeWidth={2.500} strokeLinejoin="round" />
      {full ? <G><Ellipse cx={17.500} cy={15.500} rx={12} ry={4} fill="#7A4A35" /><Rect x={10} y={11} width={6} height={5} rx={1.600} fill="#FFF8E9" transform="rotate(-10 13 13)" /><Rect x={18} y={12} width={6} height={5} rx={1.600} fill="#FFF8E9" transform="rotate(12 21 14)" /><Path d="M13 7 Q10 4 13 1 M21 7 Q18 4 21 1" stroke="#CDB8A4" strokeWidth={2} strokeLinecap="round" fill="none" /></G> : null}
    </Svg>
  );
}
export const Cups = ({ left, size }: { left: number; size: number }) => (
  <View style={{ flexDirection: 'row', gap: size * 0.12 }} accessible accessibilityLabel={`${left} of 3 cups of cocoa left`}>
    {[0, 1, 2].map((i) => <Cup key={i} size={size} full={i < left} />)}
  </View>
);

/** The painted column of weather itself, one tile tall enough to repeat. */
export function WeatherTile({ weather, width, height }: { weather: Weather; width: number; height: number }) {
  const m = WEATHER[weather].mark;
  const d = WEATHER[weather].deep;
  return (
    <Svg width={width} height={height} viewBox="0 0 76 120" preserveAspectRatio="none">
      {weather === 0 && <G stroke={m} strokeWidth={3.400} strokeLinecap="round">{[[12, 10], [34, 30], [58, 6], [22, 62], [46, 74], [66, 52], [10, 96], [36, 101], [60, 92]].map(([x, y]) => <Path key={`${x}`} d={`M${x} ${y} L${x - 3} ${y + 13}`} />)}</G>}
      {weather === 1 && <G fill={m}>{[[14, 14, 3], [52, 34, 4], [30, 58, 2.6], [64, 78, 3], [16, 92, 4], [44, 108, 2.6]].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} />)}</G>}
      {weather === 2 && <G>{[[12, 12, 5], [40, 26, 3.6], [64, 10, 4.4], [24, 52, 4], [54, 60, 5.4], [10, 84, 3.6], [38, 94, 5], [66, 100, 3.6]].map(([x, y, r]) => <G key={x}><Circle cx={x + 0.8} cy={y + 1.2} r={r + 0.8} fill={d} opacity={0.55} /><Circle cx={x} cy={y} r={r} fill={m} /></G>)}</G>}
      {weather === 3 && (
        <G fill="none" strokeLinecap="round"><Path d="M4 22 H40 Q52 20 48 11 Q42 6 38 12 M22 66 H62 Q74 68 68 79 Q60 82 60 74 M4 104 H34 Q44 104 42 95" stroke={m} strokeWidth={4} />
          <Path d="M58 34 Q68 28 70 38 Q62 44 58 34 Z M10 46 Q20 42 20 52 Q12 56 10 46 Z M52 100 Q62 94 64 104 Q56 110 52 100 Z" fill="#CF7F3F" /></G>
      )}
    </Svg>
  );
}

/** One curtain's sheet of colour: wavering edges and a few long dry strokes, like a wash of paint. */
export function WeatherSheet({ weather, width, height }: { weather: Weather; width: number; height: number }) {
  const { panel, deep, mark } = WEATHER[weather];
  return (
    <Svg width={width} height={height} viewBox="0 0 100 400" preserveAspectRatio="none">
      <Path d="M12 6 Q30 -4 52 3 Q74 -4 90 8 Q97 40 91 78 Q99 120 92 160 Q98 204 90 246 Q97 292 93 334 Q98 370 94 400 H6 Q2 366 8 328 Q1 288 9 244 Q3 200 8 158 Q0 116 9 76 Q4 38 12 6 Z" fill={panel} opacity={0.78} />
      <Path d="M78 10 Q90 60 80 120 Q92 190 82 250 Q90 330 86 400 H94 Q98 370 93 334 Q97 292 90 246 Q98 204 92 160 Q99 120 91 78 Q97 40 90 8 Z" fill={deep} opacity={0.4} />
      <Path d="M20 40 Q24 100 19 170 M24 200 Q19 270 24 350 M38 20 Q42 60 39 100" stroke={mark} strokeWidth={5} strokeLinecap="round" opacity={0.4} fill="none" />
      <Path d="M58 60 Q64 140 58 210 M62 260 Q58 320 63 380" stroke={deep} strokeWidth={6} strokeLinecap="round" opacity={0.16} fill="none" />
    </Svg>
  );
}
