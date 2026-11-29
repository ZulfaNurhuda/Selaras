import Svg, { G, Path } from 'react-native-svg';

type Props = {
  size?: number;
  // Warna daun kiri, daun kanan, cincin pemisah, dan tangkai.
  left: string;
  right: string;
  ring: string;
  stem?: string;
};

const LEAF = 'M0 0C15 -10 17 -34 0 -52 -17 -34 -15 -10 0 0z';

// Logo Selaras: dua daun dari satu pangkal (hijau dan kunyit) dengan tangkai
// menyatu di bawahnya. Warna dikirim dari pemanggil supaya cocok di latar terang/gelap.
export function Logo({ size = 44, left, right, ring, stem }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="Selaras">
      <Path d="M32 47V59" stroke={stem ?? left} strokeWidth={3.6} strokeLinecap="round" />
      <G transform="translate(32 48) rotate(-36) scale(.8)">
        <Path d={LEAF} fill={left} />
      </G>
      <G transform="translate(32 48) rotate(36) scale(.8)">
        <Path d={LEAF} fill={right} stroke={ring} strokeWidth={2.4} strokeLinejoin="round" />
      </G>
    </Svg>
  );
}
