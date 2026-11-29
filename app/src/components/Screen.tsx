import { useState, type ReactNode } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

type Props = {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  // Layar di dalam tab perlu ruang ekstra di bawah untuk tab bar melayang.
  tabbed?: boolean;
  gap?: number; // jarak judul ke bagian pertama, mengikuti frame layar
  children: ReactNode;
};

// Kerangka layar dengan judul besar. Saat digulir, judul besar memudar dan
// bilah judul ringkas muncul (pola large title ala iOS).
export function Screen({ title, subtitle, right, tabbed = false, gap = 16, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [y] = useState(() => new Animated.Value(0));
  const compact = y.interpolate({
    inputRange: [24, 64],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  return (
    <View style={{ flex: 1, backgroundColor: theme.background, paddingTop: insets.top }}>
      {title ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.compact,
            {
              top: insets.top,
              opacity: compact,
              backgroundColor: theme.background,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <Text style={[typography.headline, { color: theme.ink }]}>{title}</Text>
        </Animated.View>
      ) : null}
      <Animated.ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: spacing.xxl,
        }}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], {
          useNativeDriver: false,
        })}
        showsVerticalScrollIndicator={false}
      >
        {title ? (
          <View style={[styles.header, { marginBottom: gap }]}>
            <View style={{ flex: 1 }}>
              <Text
                accessibilityRole="header"
                style={[typography.largeTitle, { color: theme.ink }]}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text style={[typography.callout, { color: theme.muted, marginTop: 2 }]}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {right}
          </View>
        ) : null}
        {children}
      </Animated.ScrollView>
    </View>
  );
}

// Untuk layar Stack (header disediakan navigator): hanya area gulir berlatar tema.
export function Body({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: spacing.lg,
        paddingBottom: spacing.xxxl,
      }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  compact: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 5,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
