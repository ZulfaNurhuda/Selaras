import { StyleSheet } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Ilustrasi pengganti foto: bukan wujud asli tempatnya, hanya penanda jenisnya.
const SCENES: [RegExp, string][] = [
  // pura: atap bertingkat (meru)
  [
    /pura|religi/,
    'M96 44h28l-5 8h-18zM90 55h40l-6 9H96zM84 67h52l-7 10H91zM98 77h24v23H98zM60 70h10v30H60zM150 70h10v30h-10z',
  ],
  // candi: stupa bertingkat
  [
    /candi|sejarah/,
    'M107 36h6v10h-6zM96 62c0-22 28-22 28 0zM82 62h56v10H82zM70 72h80v12H70zM56 84h108v16H56z',
  ],
  // desa adat: rumah beratap lengkung
  [/desa|adat/, 'M60 40c22 30 78 30 100 0l-8 34H68zM74 74h72v8H74zM80 82h8v18h-8zM132 82h8v18h-8z'],
  // museum, keraton, kota tua: pilar
  [
    /museum|keraton|kota/,
    'M62 58l48-24 48 24zM68 60h84v6H68zM72 66h10v28H72zM95 66h10v28H95zM118 66h10v28h-10zM141 66h8v28h-8zM64 94h92v6H64z',
  ],
  // pantai dan laut
  [
    /pantai|bahari|laut/,
    'M0 74q27-12 55 0t55 0 55 0 55 0v26H0zM150 70c0-18 4-28 12-34-12 0-20 5-24 12 6-2 10-1 12 2-4 8-4 14-4 20z',
  ],
  // alam (cadangan): gunung
  [/./, 'M20 100L82 42l26 24 22-30 70 64z'],
];

export function CategoryArt({ category, color }: { category: string; color: string }) {
  const slug = (category ?? '').toLowerCase();
  const path = (SCENES.find(([re]) => re.test(slug)) ?? SCENES[SCENES.length - 1]!)[1];
  return (
    <Svg
      aria-hidden
      width="100%"
      height="100%"
      viewBox="0 0 220 120"
      preserveAspectRatio="xMidYMid slice"
      style={StyleSheet.absoluteFill}
    >
      <Circle cx={172} cy={30} r={14} fill={color} opacity={0.3} />
      <Path
        d="M28 34h34a8 8 0 000-16 12 12 0 00-22-2 9 9 0 00-12 18z"
        fill={color}
        opacity={0.18}
      />
      <Path d={path} fill={color} opacity={0.65} />
      <Rect x={0} y={100} width={220} height={20} fill={color} opacity={0.3} />
    </Svg>
  );
}
