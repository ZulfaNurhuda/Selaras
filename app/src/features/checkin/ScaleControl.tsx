import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Leaf } from '../../components/Leaf';
import { fonts, minTouchTarget, radius, typography } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

type Props = {
  label: string;
  value: number | null;
  onChange: (v: number) => void;
  lowLabel: string;
  highLabel: string;
  // Label tiap tingkat 1..5 (ditampilkan di kanan judul setelah dipilih).
  levels: readonly string[];
  // Skala terbalik (stres): nilai tinggi memakai warna dari ujung lain palet.
  reversed?: boolean;
};

// Skala "takaran" 1 sampai 5: lima helai daun. Nilai terpilih diberi cincin dan
// helai sampai nilai itu terisi warna suasana hati. Tiap pilihan 48dp dan punya
// accessibilityLabel yang menyebut posisinya di skala, jadi arti tidak hanya
// bergantung pada warna.
export function ScaleControl({
  label,
  value,
  onChange,
  lowLabel,
  highLabel,
  levels,
  reversed = false,
}: Props) {
  const theme = useTheme();
  const toneIndex = value === null ? -1 : reversed ? 5 - value : value - 1;
  const tone = value === null ? theme.primary : (theme.mood[toneIndex] ?? theme.primary);
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.head}>
        <Text style={[typography.headline, { color: theme.ink }]}>{label}</Text>
        {value !== null ? (
          <Text style={[typography.label, { color: theme.primary }]}>{levels[value - 1]}</Text>
        ) : null}
      </View>
      <View style={styles.row} accessibilityRole="radiogroup">
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = value !== null && n <= value;
          const selected = value === n;
          return (
            <Pressable
              key={n}
              onPress={() => onChange(n)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`${label} ${n} dari 5`}
              style={[styles.cell, selected ? { borderColor: tone, borderWidth: 2 } : null]}
            >
              <Leaf size={32} color={filled ? tone : theme.border} />
            </Pressable>
          );
        })}
      </View>
      <View style={styles.labelsRow}>
        <Text style={[styles.endLabel, { color: theme.muted }]}>{lowLabel}</Text>
        <Text style={[styles.endLabel, { color: theme.muted }]}>{highLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingTop: 16,
    paddingBottom: 17,
    paddingHorizontal: 16,
    gap: 9,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 24,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  cell: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: minTouchTarget / 2,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelsRow: { flexDirection: 'row', justifyContent: 'space-between', height: 16, marginTop: -2 },
  endLabel: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 18 },
});
