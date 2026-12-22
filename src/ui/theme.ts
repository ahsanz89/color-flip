import { StyleSheet, type ViewStyle } from 'react-native';

/** Gouache on cream paper: warm plum ink, muted cosy colours, nothing pure white or black. */
export const C = {
  ink: '#43324A', inkSoft: '#6F5C70', paper: '#FFF8E9', paperDim: '#F5E7CD', line: '#E3CFAC', off: '#B9A79C',
  primary: '#2C7A82', primaryEdge: '#1C5359', onPrimary: '#FFF8E9',
  accent: '#F4AE62', accentEdge: '#CB7F3A', onAccent: '#43324A',
  plainEdge: '#D9BF93', softEdge: '#DCC59D', good: '#4F8F5B', white: '#FFFDF7',
  gold: '#F6C24B', wood: '#A9714B', woodDark: '#7F5035', rose: '#E27D72',
};
export const F = { display: 'Chewy_400Regular', body: 'Figtree_600SemiBold', bold: 'Figtree_800ExtraBold' };
/** Hand-cut shapes: no two corners are the same. */
export const SHAPE = {
  button: { borderTopLeftRadius: 30, borderTopRightRadius: 20, borderBottomRightRadius: 32, borderBottomLeftRadius: 22 } as ViewStyle,
  card: { borderTopLeftRadius: 34, borderTopRightRadius: 22, borderBottomRightRadius: 38, borderBottomLeftRadius: 26 } as ViewStyle,
  icon: { borderTopLeftRadius: 22, borderTopRightRadius: 26, borderBottomRightRadius: 20, borderBottomLeftRadius: 27 } as ViewStyle,
};
export const text = StyleSheet.create({
  title: { fontFamily: F.display, fontSize: 32, color: C.ink },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.inkSoft },
  strong: { fontFamily: F.bold, fontSize: 16, color: C.ink },
});

/** Each weather's panel, its darker tone for marks, and the tone of its patch on the ground. */
export const WEATHER = [
  { panel: '#7E9CBF', mark: '#DDEAF5', deep: '#54749B', ground: '#6C93BD' },
  { panel: '#FBD677', mark: '#FFF3C6', deep: '#E8A33A', ground: '#FBE08F' },
  { panel: '#DCE3F2', mark: '#FFFFFF', deep: '#9AA9CC', ground: '#F6F8FD' },
  { panel: '#A9D3C2', mark: '#EFFAF3', deep: '#4E9486', ground: '#C98B52' },
] as const;

/** The five places, in walking order. */
export const SCENES = [
  { sky: ['#BFE0E2', '#FBEFD2'], far: '#A9CDB0', mid: '#8CBB8B', near: '#74A874', ground: '#86B565', path: '#EBD5A5', tuft: '#5F9457', bloom: ['#FFF8E9', '#F2B84B'] },
  { sky: ['#9FD3DF', '#FCE9CF'], far: '#7FBECB', mid: '#5FA9BC', near: '#EFD6A0', ground: '#E9C98A', path: '#FAEACA', tuft: '#CFA865', bloom: ['#F3A89B', '#FFF8E9'] },
  { sky: ['#F9CF9C', '#FCEBCB'], far: '#E0A978', mid: '#CF8C5C', near: '#B87550', ground: '#C98F54', path: '#F0D3A0', tuft: '#A2663B', bloom: ['#E8843C', '#F6CC74'] },
  { sky: ['#D9C5E6', '#FBE3DA'], far: '#B7A6D3', mid: '#9D8AC2', near: '#8573B0', ground: '#93A878', path: '#EADCC0', tuft: '#6E8A5E', bloom: ['#A58CC9', '#FFF8E9'] },
  { sky: ['#3F4C7D', '#8C86B5'], far: '#525C8E', mid: '#434D7E', near: '#38446F', ground: '#4C6680', path: '#A3A9BF', tuft: '#38506A', bloom: ['#C9D3EA', '#8C9BD0'] },
] as const;
