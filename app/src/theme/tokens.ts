// Identitas visual Selaras: "kemasan jamu". Hijau daun sebagai warna utama,
// kunyit untuk sorotan, jahe untuk peringatan lembut, merah cap hanya untuk
// stempel. Judul memakai Young Serif (cetakan kemasan), isi dan UI memakai
// Figtree. Sumber kebenaran desain ada di file Figma TSTxPAWM (halaman
// "[Health & Wellbeing] Design System").
import { Platform } from 'react-native';

type Colors = {
  scheme: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  muted: string;
  border: string;
  outline: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  onPrimarySoft: string;
  secondary: string;
  onSecondary: string;
  secondarySoft: string;
  onSecondarySoft: string;
  accent: string;
  accentSoft: string;
  onAccentSoft: string;
  stamp: string;
  // Nama lama dipertahankan sebagai alias: sage = teks di atas kunyit lembut.
  sage: string;
  sageSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  success: string;
  successSoft: string;
  tabBar: string;
  mood: readonly string[];
};

// Skala suasana hati 1..5: dari indigo senja (berat) ke jahe (cerah). Selalu
// disertai jumlah helai daun dan label teks, tidak pernah hanya warna.
const moodLight = ['#5C60A8', '#5E8BB0', '#6BA37A', '#E3B023', '#E27A2B'] as const;
const moodDark = ['#8D91D6', '#86B1D4', '#86C197', '#F0C64B', '#F29A52'] as const;

const light: Colors = {
  scheme: 'light',
  background: '#EEF3EA',
  surface: '#F8FAF5',
  surfaceAlt: '#E3EBDD',
  ink: '#14231C',
  muted: '#4A5E52',
  border: '#C9D5C8',
  outline: '#6F8276',
  primary: '#1E5B46',
  primarySoft: '#CFE6D8',
  onPrimary: '#FFFFFF',
  onPrimarySoft: '#0C3326',
  secondary: '#E3A21A',
  onSecondary: '#2B1D00',
  secondarySoft: '#F8E3A8',
  onSecondarySoft: '#4A3300',
  accent: '#B4531F',
  accentSoft: '#F6D9C6',
  onAccentSoft: '#4A1D07',
  stamp: '#A8322A',
  sage: '#4A3300',
  sageSoft: '#F8E3A8',
  danger: '#B3261E',
  dangerSoft: '#F9DEDC',
  warning: '#9A5B00',
  success: '#2E6B45',
  successSoft: '#D6EBDD',
  tabBar: '#F8FAF5',
  mood: moodLight,
};

const dark: Colors = {
  scheme: 'dark',
  background: '#0E1A15',
  surface: '#14231C',
  surfaceAlt: '#1C3027',
  ink: '#E6EFE8',
  muted: '#A9BCB0',
  border: '#2C4137',
  outline: '#7F9487',
  primary: '#8FD0AE',
  primarySoft: '#1F4A38',
  onPrimary: '#0A3322',
  onPrimarySoft: '#CFE6D8',
  secondary: '#F2BE4A',
  onSecondary: '#2B1D00',
  secondarySoft: '#5A4208',
  onSecondarySoft: '#F8E3A8',
  accent: '#F0A178',
  accentSoft: '#6B3014',
  onAccentSoft: '#F6D9C6',
  stamp: '#E56A5F',
  sage: '#F8E3A8',
  sageSoft: '#5A4208',
  danger: '#F2B8B5',
  dangerSoft: '#5A1A16',
  warning: '#F0C46E',
  success: '#8FD0AE',
  successSoft: '#1F4A38',
  tabBar: '#14231C',
  mood: moodDark,
};

export type Theme = Colors;

export function buildTheme(scheme: 'light' | 'dark'): Theme {
  return scheme === 'dark' ? dark : light;
}

// Skala spasi kelipatan 4.
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 8, md: 14, lg: 20, xl: 28, full: 999 } as const;

// Nama keluarga font dari @expo-google-fonts (dimuat di app/_layout.tsx).
// Di Android bobot ditentukan oleh nama keluarga, bukan fontWeight.
export const fonts = {
  serif: 'YoungSerif_400Regular',
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
} as const;

// Skala tipe mengikuti peran Material 3 (Display, Headline, Title, Body, Label).
export const typography = {
  display: { fontFamily: fonts.serif, fontSize: 36, lineHeight: 44, letterSpacing: -0.3 },
  largeTitle: { fontFamily: fonts.serif, fontSize: 28, lineHeight: 36 },
  title: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 28 },
  headline: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, letterSpacing: 0.1 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, letterSpacing: 0.15 },
  callout: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, letterSpacing: 0.2 },
  footnote: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, letterSpacing: 0.2 },
  caption: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, letterSpacing: 0.4 },
  label: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, letterSpacing: 0.1 },
  // Teks kontrol (tombol, chip, tautan) di Figma: 14.
  control: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 22, letterSpacing: 0.1 },
};

export const minTouchTarget = 48;

// Label skala suasana hati. Tidak ada emoji: skala digambar sebagai helai daun.
export const moodLabels = ['Berat', 'Kurang baik', 'Biasa saja', 'Baik', 'Cerah'] as const;

// Tema Selaras hampir tanpa bayangan: kartu dibatasi garis tepi tipis seperti
// label kemasan. Bayangan hanya untuk elemen yang melayang.
export const shadow = (dark: boolean) =>
  Platform.select({
    web: { boxShadow: dark ? '0 4px 14px rgba(0,0,0,0.35)' : '0 4px 14px rgba(20,35,28,0.10)' },
    default: {
      shadowColor: dark ? '#000' : '#14231C',
      shadowOpacity: dark ? 0.35 : 0.1,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    },
  }) as object;
