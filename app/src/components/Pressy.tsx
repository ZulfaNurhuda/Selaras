import { useState, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

// Pressable dengan umpan balik sentuh halus (mengecil sedikit saat ditekan).
// Properti penempatan di induk (flex, alignSelf, width) dipasang di pembungkus
// luar yang beranimasi, sisanya di Pressable supaya isi tertata seperti biasa.
export function Pressy({ style, children, onPressIn, onPressOut, ...rest }: Props) {
  const [scale] = useState(() => new Animated.Value(1));
  const to = (v: number) =>
    Animated.spring(scale, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 0 }).start();
  const { flex, flexGrow, flexShrink, alignSelf, width, ...inner } =
    StyleSheet.flatten(style) ?? {};
  return (
    <Animated.View style={{ flex, flexGrow, flexShrink, alignSelf, width, transform: [{ scale }] }}>
      <Pressable
        {...rest}
        style={inner}
        onPressIn={(e) => {
          to(0.97);
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          to(1);
          onPressOut?.(e);
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
