import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

type Props = { name: keyof typeof Ionicons.glyphMap; color: string; bg: string; size?: number };

// Ikon di dalam lingkaran lembut, dipakai di kartu, baris daftar, dan state kosong.
export function IconBadge({ name, color, bg, size = 44 }: Props) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={name} size={size * 0.5} color={color} />
    </View>
  );
}
