import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

type Props = {
  children: ReactNode;
  tone?: 'plain' | 'soft' | 'primary' | 'accent' | 'sage';
  // Bingkai ganda seperti label sachet: garis luar solid, garis dalam putus-putus.
  framed?: boolean;
  style?: StyleProp<ViewStyle>;
};

// Kartu dasar: sudut besar, garis tepi tipis seperti label cetak, tanpa bayangan.
export function Card({ children, tone = 'plain', framed = false, style }: Props) {
  const theme = useTheme();
  const bg = {
    plain: theme.surface,
    soft: theme.surfaceAlt,
    primary: theme.primarySoft,
    accent: theme.accentSoft,
    sage: theme.sageSoft,
  }[tone];
  const border = tone === 'plain' ? theme.border : 'transparent';
  if (framed) {
    return (
      <View
        style={[
          styles.card,
          styles.framedOuter,
          { backgroundColor: bg, borderColor: border },
          style,
        ]}
      >
        <View style={[styles.framedInner, { borderColor: theme.outline }]}>{children}</View>
      </View>
    );
  }
  return (
    <View
      style={[styles.card, { backgroundColor: bg, borderColor: border, borderWidth: 1 }, style]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: spacing.lg },
  framedOuter: { padding: spacing.sm, borderWidth: 1 },
  framedInner: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: spacing.md,
  },
});
