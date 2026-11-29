import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text } from 'react-native';

import { radius, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

// Chip filter 44dp (area sentuh 48 lewat hitSlop). Terpilih: kunyit lembut + centang.
export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const fg = selected ? theme.onSecondarySoft : theme.muted;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      hitSlop={{ top: 4, bottom: 4 }}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? theme.secondarySoft : 'transparent',
          borderColor: selected ? theme.secondarySoft : theme.outline,
        },
      ]}
    >
      {selected ? <Ionicons name="checkmark" size={18} color={fg} /> : null}
      <Text style={[typography.control, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.md - 2,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginRight: spacing.sm,
  },
});
