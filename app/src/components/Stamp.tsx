import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { fonts } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

// Penanda tercatat yang tenang: pil lembut dengan centang (komponen Stamp/Tercatat di Figma).
export function Stamp({ label }: { label: string }) {
  const theme = useTheme();
  return (
    <View
      style={[styles.box, { backgroundColor: theme.primarySoft }]}
      accessible
      accessibilityLabel={label}
    >
      <Ionicons name="checkmark" size={16} color={theme.onPrimarySoft} />
      <Text style={[styles.text, { color: theme.onPrimarySoft }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingLeft: 10,
    paddingRight: 15,
    paddingVertical: 11,
  },
  text: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
});
