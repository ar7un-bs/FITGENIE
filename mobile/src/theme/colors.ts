export type ThemeMode = 'dark' | 'light';

export interface ThemePalette {
  mode: ThemeMode;
  bg: string;
  bgGradientTop: string;
  bgGradientBottom: string;
  bgElevated: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  borderLight: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  accent: string;
  accentDeep: string;
  accentSoft: string;
  onAccent: string;

  contrastBg: string;
  onContrast: string;

  dockBg: string;
  dockActiveBg: string;
  dockActiveIcon: string;
  dockInactiveIcon: string;

  barMuted: string;
  danger: string;
  dangerSoft: string;
}

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  bg: '#102322',
  bgGradientTop: '#123531',
  bgGradientBottom: '#282525',
  bgElevated: '#203534',
  surface: '#203534',
  surfaceAlt: '#2A4542',
  border: '#FFFFFF14',
  borderLight: '#FFFFFF23',

  textPrimary: '#F1FBF7',
  textSecondary: '#C0D3D0',
  textMuted: '#A3BBB6',

  accent: '#6ADCC2',
  accentDeep: '#43BDA6',
  accentSoft: '#284F47',
  onAccent: '#092A23',

  contrastBg: '#E9F9F2',
  onContrast: '#102522',

  dockBg: '#1A302F',
  dockActiveBg: '#2C514C',
  dockActiveIcon: '#85E7CB',
  dockInactiveIcon: '#B1C8C5',

  barMuted: '#456661',
  danger: '#FF9787',
  dangerSoft: '#532E2D',
};

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  bg: '#F7F6EA',
  bgGradientTop: '#D4F2E9',
  bgGradientBottom: '#FFDDCA',
  bgElevated: '#FFFDF9',
  surface: '#FFFFFFCC',
  surfaceAlt: '#EDF5F1',
  border: '#FFFFFFB8',
  borderLight: '#143D351C',

  textPrimary: '#142F2C',
  textSecondary: '#45625D',
  textMuted: '#57736F',

  accent: '#097963',
  accentDeep: '#056454',
  accentSoft: '#D7F4E9',
  onAccent: '#FFFFFF',

  contrastBg: '#173D36',
  onContrast: '#FFFFFF',

  dockBg: '#FFFCF7',
  dockActiveBg: '#D9F4EB',
  dockActiveIcon: '#056F5B',
  dockInactiveIcon: '#526963',

  barMuted: '#C9DED7',
  danger: '#B5372F',
  dangerSoft: '#FCE3DD',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const RADIUS = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;
