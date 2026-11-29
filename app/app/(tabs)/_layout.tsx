import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { strings } from '../../src/strings';
import { fonts } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

type IconName = keyof typeof Ionicons.glyphMap;

// Bilah navigasi bawah gaya Material 3: ikon di dalam "pil" indikator (64x32)
// bila aktif, label wajib, satu-satunya penanda aktif adalah pil itu.
// Ikon selalu versi garis (outline), sama dengan Figma.
const icon = (name: IconName) =>
  function TabIcon({ color, focused }: { color: unknown; focused: boolean }) {
    const theme = useTheme();
    return (
      <View
        style={{
          width: 64,
          height: 32,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: focused ? theme.primarySoft : 'transparent',
        }}
      >
        <Ionicons name={name} color={focused ? theme.onPrimarySoft : (color as string)} size={24} />
      </View>
    );
  };

export default function TabsLayout() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarAllowFontScaling: false,
        tabBarActiveTintColor: theme.ink,
        tabBarInactiveTintColor: theme.muted,
        tabBarLabelStyle: {
          fontFamily: fonts.semibold,
          fontSize: 13,
          lineHeight: 18,
          marginTop: 3,
        },
        tabBarStyle: {
          height: 80 + insets.bottom,
          paddingTop: 12,
          paddingHorizontal: 8,
          paddingBottom: Math.max(insets.bottom, 12),
          backgroundColor: theme.tabBar,
          borderTopWidth: 1,
          borderTopColor: theme.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: strings.tabs.home, tabBarIcon: icon('home-outline') }}
      />
      <Tabs.Screen
        name="learn"
        options={{ title: strings.tabs.learn, tabBarIcon: icon('book-outline') }}
      />
      <Tabs.Screen
        name="explore"
        options={{ title: strings.tabs.explore, tabBarIcon: icon('heart-outline') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: strings.tabs.profile, tabBarIcon: icon('person-outline') }}
      />
    </Tabs>
  );
}
