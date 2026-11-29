import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

// Satu helai daun, satuan skala "takaran" 1 sampai 5. Hiasan: arti skala
// dibaca dari label teks dan accessibilityLabel pilihan, bukan dari gambar ini.
export function Leaf({ size = 32, color }: { size?: number; color: string }) {
  return (
    <View aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M4.5 19.5C4.5 10.5 9 5 20 3.8c0 10-4.5 15-12.5 15.7z" fill={color} />
      </Svg>
    </View>
  );
}
