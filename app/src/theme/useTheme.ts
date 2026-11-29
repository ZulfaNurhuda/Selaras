import { useColorScheme } from 'react-native';

import { buildTheme, shadow, type Theme } from './tokens';

// Mengikuti preferensi tampilan sistem (terang/gelap).
export function useTheme(): Theme {
  return buildTheme(useColorScheme() === 'dark' ? 'dark' : 'light');
}

export function useShadow(): object {
  return shadow(useColorScheme() === 'dark');
}
