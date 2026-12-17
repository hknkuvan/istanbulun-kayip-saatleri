import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export const GameTheme = {
  // Core Midnight Bosphorus & 1987 Brass Palette
  midnightDeep: '#07141C',
  harborTeal: '#0D2430',
  deepSlate: '#122E3D',
  glassPanel: 'rgba(10, 26, 36, 0.88)',
  glassPanelStrong: 'rgba(8, 22, 30, 0.95)',

  // Accents
  antiqueGold: '#D4A857',
  brightGold: '#F3D083',
  amberGlow: '#E89B42',
  frostCyan: '#7EC8DC',
  frostDim: 'rgba(126, 200, 220, 0.25)',
  seafoam: '#4EA59E',

  // Paper & Ink
  parchment: '#F5EFE1',
  mutedCream: '#C8BFA8',
  ticketPaper: '#EFE3C5',
  ticketPaperDark: '#D8C59A',
  ticketInk: '#261C11',

  // Status colors
  success: '#5BC299',
  warning: '#EAB45A',
  danger: '#E07567',

  // Typography (serif for literary display, crisp system sans for body)
  displayFont: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'Georgia',
  }),
  monoFont: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
} as const;

export const Haptic = {
  light() {
    if (Platform.OS === 'web') return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  medium() {
    if (Platform.OS === 'web') return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  },
  success() {
    if (Platform.OS === 'web') return;
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success
    ).catch(() => {});
  },
};
