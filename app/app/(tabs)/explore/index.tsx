import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import {
  addBookmark,
  deleteBookmark,
  getVisitGuide,
  listDestinationsByRegion,
  listNearbyDestinations,
  listRegions,
  type NearbyDestination,
} from '../../../src/api/endpoints/explore';
import { Banner } from '../../../src/components/Banner';
import { CategoryArt } from '../../../src/components/CategoryArt';
import { Chip } from '../../../src/components/Chip';
import { Pressy } from '../../../src/components/Pressy';
import { QueryBoundary } from '../../../src/components/QueryBoundary';
import { Screen } from '../../../src/components/Screen';
import { WifiOff } from '../../../src/components/WifiOff';
import { strings } from '../../../src/strings';
import { fonts, radius, spacing, typography } from '../../../src/theme/tokens';
import { useTheme } from '../../../src/theme/useTheme';

// Label tingkat akses kesehatan dari panduan kunjungan ("Akses baik", "Akses sedang").
function accessLabel(level: string | undefined): string | null {
  if (!level) return null;
  const l = level.toLowerCase();
  if (['good', 'baik', 'high', 'tinggi'].includes(l)) return 'Akses baik';
  if (['moderate', 'medium', 'sedang'].includes(l)) return 'Akses sedang';
  if (['limited', 'low', 'poor', 'terbatas', 'rendah', 'kurang'].includes(l))
    return 'Akses terbatas';
  return `Akses ${l}`;
}

function AccessPill({ item }: { item: NearbyDestination }) {
  const theme = useTheme();
  const guide = useQuery({
    queryKey: ['visit-guide-level', item.ref],
    queryFn: () => getVisitGuide(item.ref, item.lat, item.lon),
    staleTime: 10 * 60 * 1000,
  });
  const data = guide.data?.data as
    | {
        readiness?: {
          medical_access?: { level?: string; nearest_facility?: unknown };
          meta?: { unavailable?: string[] };
        };
      }
    | undefined;
  // Tanpa data faskes, tingkat "terbatas" menyesatkan.
  const failed =
    data?.readiness?.meta?.unavailable?.includes('facilities') &&
    !data.readiness.medical_access?.nearest_facility;
  const label = failed
    ? strings.explore.accessUnavailable
    : accessLabel(data?.readiness?.medical_access?.level);
  if (!label) return <View style={{ height: 22 }} />;
  // Akses yang belum tersedia memakai warna netral, bukan warna tingkat akses.
  const unavailable = label === strings.explore.accessUnavailable;
  const fg = unavailable ? theme.muted : theme.success;
  return (
    <View
      style={[styles.pill, { backgroundColor: unavailable ? theme.surfaceAlt : theme.successSoft }]}
    >
      <Svg width={12} height={12} viewBox="0 0 12 12">
        <Rect x={1} y={1} width={10} height={10} rx={2} stroke={fg} strokeWidth={1.2} fill="none" />
        <Path d="M6 3.6v4.8M3.6 6h4.8" stroke={fg} strokeWidth={1.2} strokeLinecap="round" />
      </Svg>
      <Text style={[styles.pillText, { color: fg }]}>{label}</Text>
    </View>
  );
}

// Layar Healing mengikuti "08 Healing" di Figma: judul, chip "Dekat saya" dan
// provinsi, catatan izin lokasi, lalu kartu tempat dengan foto, tingkat akses dan bintang.
export default function ExploreScreen() {
  const theme = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  // 'gps' bila dari lokasi perangkat, selain itu nama provinsi yang dipilih.
  const [source, setSource] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);

  const locate = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setDenied(true);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setDenied(false);
      setSource('gps');
      setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
    } catch {
      // Lokasi gagal dibaca (GPS mati, galat peramban): tawarkan pilihan kota.
      setDenied(true);
    }
  }, []);

  useEffect(() => {
    // Minta lokasi sekali saat layar dibuka. Pemanggilan ulang lewat chip "Dekat saya".
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setDenied(true);
          return;
        }
        const pos = await Location.getCurrentPositionAsync({});
        setSource('gps');
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      } catch {
        setDenied(true);
      }
    })();
  }, []);

  const region = source !== null && source !== 'gps' ? source : null;
  const chosen = region !== null || coords !== null;
  const listKey = ['nearby-destinations', region ?? coords];
  const nearbyQuery = useQuery({
    queryKey: listKey,
    queryFn: () =>
      region !== null
        ? listDestinationsByRegion(region)
        : listNearbyDestinations(coords!.lat, coords!.lon),
    enabled: chosen,
  });
  const regionsQuery = useQuery({
    queryKey: ['regions'],
    queryFn: listRegions,
    staleTime: 10 * 60 * 1000,
  });
  // Provinsi terbanyak lebih dulu, sama dengan urutan chip di Figma.
  const regions = [
    ...((regionsQuery.data?.data as { items?: { name: string; count: number }[] })?.items ?? []),
  ]
    .filter((r) => typeof r.count === 'number')
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const toggleStar = async (item: NearbyDestination) => {
    // Optimistis: ubah cache dulu, baru panggil server, kembalikan bila gagal.
    queryClient.setQueryData(listKey, (old: typeof nearbyQuery.data) => {
      if (!old) return old;
      return {
        ...old,
        data: {
          items: old.data.items.map((i) =>
            i.ref === item.ref ? { ...i, starred: !i.starred } : i,
          ),
        },
      };
    });
    try {
      if (item.starred && item.bookmark_id) await deleteBookmark(item.bookmark_id);
      else await addBookmark(item.ref);
    } catch {
      queryClient.invalidateQueries({ queryKey: listKey });
    }
  };

  // Keadaan offline dan data terakhir (Figma 13 dan 14) tidak menampilkan baris chip.
  const hideChips = chosen && (nearbyQuery.isError || nearbyQuery.data?.meta.stale === true);
  const chips = hideChips ? null : (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -20, marginBottom: 16, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: 20 }}
    >
      <Chip
        label={strings.explore.nearMe}
        selected={source === 'gps'}
        onPress={() => void locate()}
      />
      {regions.map((r) => (
        <Chip
          key={r.name}
          label={r.name}
          selected={source === r.name}
          onPress={() => setSource(r.name)}
        />
      ))}
    </ScrollView>
  );

  return (
    <Screen tabbed title={strings.explore.title} subtitle={strings.explore.subtitle}>
      {chips}
      {denied && !chosen ? (
        <View style={[styles.denied, { backgroundColor: theme.surfaceAlt }]}>
          <Ionicons name="locate-outline" size={18} color={theme.muted} />
          <Text style={[styles.deniedText, { color: theme.muted }]}>
            {strings.explore.locationDenied}
          </Text>
        </View>
      ) : null}
      {!chosen ? (
        <Text
          style={[
            typography.title,
            { color: theme.ink, marginTop: spacing.xl, marginBottom: spacing.md },
          ]}
        >
          {strings.explore.pickCity}
        </Text>
      ) : nearbyQuery.isError && !nearbyQuery.data ? (
        <>
          <View style={{ marginTop: 4, marginBottom: 4 }}>
            <Banner kind="offline" text={strings.banner.offline} />
          </View>
          <View
            style={[styles.offline, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <View style={[styles.offlineHalo, { backgroundColor: theme.surfaceAlt }]}>
              <WifiOff size={32} color={theme.muted} />
            </View>
            <Text style={[styles.offlineTitle, { color: theme.ink }]}>
              {strings.offlineState.title}
            </Text>
            <Text style={[styles.offlineMessage, { color: theme.muted }]}>
              {strings.offlineState.message}
            </Text>
            <Pressable
              onPress={() => void nearbyQuery.refetch()}
              accessibilityRole="button"
              accessibilityLabel={strings.common.retry}
              style={[styles.retry, { borderColor: theme.outline }]}
            >
              <Text style={[styles.retryText, { color: theme.primary }]}>
                {strings.common.retry}
              </Text>
            </Pressable>
          </View>
        </>
      ) : (
        <QueryBoundary
          query={nearbyQuery}
          empty={{ title: strings.explore.emptyNearby, icon: 'compass-outline' }}
          isEmpty={(env) => env.data.items.length === 0}
        >
          {(env) => (
            <>
              {env.meta.stale || nearbyQuery.isError ? (
                <Banner kind="stale" text={strings.banner.stale} />
              ) : null}
              {env.meta.partial ? <Banner kind="partial" text={strings.banner.partial} /> : null}
              {env.data.items.map((item) => (
                <View
                  key={item.ref}
                  style={[
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}
                >
                  <Pressy
                    onPress={() =>
                      router.push(
                        item.image_url
                          ? `/explore/${item.ref}?image=${encodeURIComponent(item.image_url)}`
                          : `/explore/${item.ref}?category=${encodeURIComponent(item.category)}`,
                      )
                    }
                    style={styles.cardMain}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.name}, ${item.region}${
                      item.distance_km != null ? `, ${item.distance_km.toFixed(1)} km` : ''
                    }`}
                  >
                    {item.image_url ? (
                      <Image
                        source={{ uri: item.image_url }}
                        style={[styles.photo, { backgroundColor: theme.surfaceAlt }]}
                        contentFit="cover"
                        accessibilityIgnoresInvertColors
                        accessible={false}
                      />
                    ) : (
                      <View
                        style={[
                          styles.photo,
                          { backgroundColor: theme.sageSoft, overflow: 'hidden' },
                        ]}
                      >
                        <CategoryArt category={item.category} color={theme.sage} />
                      </View>
                    )}
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={[styles.name, { color: theme.ink }]}>{item.name}</Text>
                      <Text style={[styles.region, { color: theme.muted }]}>{item.region}</Text>
                      <AccessPill item={item} />
                    </View>
                  </Pressy>
                  <Pressable
                    onPress={() => toggleStar(item)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      item.starred
                        ? strings.explore.unstarPlace(item.name)
                        : strings.explore.starPlace(item.name)
                    }
                    style={styles.starButton}
                  >
                    <Ionicons
                      name="star-outline"
                      size={24}
                      color={item.starred ? theme.secondary : theme.muted}
                    />
                  </Pressable>
                </View>
              ))}
            </>
          )}
        </QueryBoundary>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  denied: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 38,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  offline: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  offlineHalo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineTitle: {
    fontFamily: fonts.serif,
    fontSize: 20,
    lineHeight: 28,
    textAlign: 'center',
    marginTop: 4,
  },
  offlineMessage: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 2,
  },
  retry: {
    marginTop: 3,
    height: 48,
    paddingHorizontal: 26,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 22 },
  deniedText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    paddingLeft: 10,
    paddingRight: 10,
    marginBottom: 16,
  },
  photo: { width: 72, height: 72, borderRadius: radius.md },
  cardMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  name: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  region: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 22,
    borderRadius: 8,
    paddingLeft: 8,
    paddingRight: 13,
  },
  pillText: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 18 },
  starButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
