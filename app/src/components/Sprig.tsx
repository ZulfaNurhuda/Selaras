import { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

type Props = {
  width: number;
  height: number;
  color: string;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
};

// Ranting botani bergaris: batang tegak, lima pasang daun simetris, satu daun
// puncak. Batang menyentuh dasar kotak supaya bisa "tumbuh" dari tepi layar.
// Hiasan murni, disembunyikan dari pembaca layar.
export function Sprig({ width, height, color, strokeWidth = 1.4, style }: Props) {
  const d = useMemo(() => {
    const H = Math.round((120 * height) / width);
    const n = 5;
    const top = 48;
    const step = (H - top - 6) / n;
    const parts = [`M60 ${H}V${top - 8}`];
    for (let i = 0; i < n; i++) {
      const y = top + 20 + i * step;
      const L = 44 - i * 3;
      parts.push(
        `M60 ${y}C${60 - L * 0.4} ${y - 4} ${60 - L * 0.9} ${y - L * 0.35} ${60 - L} ${y - L * 0.75}C${60 - L * 0.3} ${y - L * 0.75} ${60 - 6} ${y - L * 0.4} 60 ${y}Z`,
        `M60 ${y}C${60 + L * 0.4} ${y - 4} ${60 + L * 0.9} ${y - L * 0.35} ${60 + L} ${y - L * 0.75}C${60 + L * 0.3} ${y - L * 0.75} ${60 + 6} ${y - L * 0.4} 60 ${y}Z`,
      );
    }
    parts.push(
      `M60 ${top - 8}C48 ${top - 18} 48 ${top - 34} 60 ${top - 40}C72 ${top - 34} 72 ${top - 18} 60 ${top - 8}Z`,
    );
    return { d: parts.join(''), H };
  }, [width, height]);
  return (
    <View aria-hidden pointerEvents="none" style={style}>
      <Svg width={width} height={height} viewBox={`0 0 120 ${d.H}`}>
        <Path
          d={d.d}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
