import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  addBookmark,
  deleteBookmark,
  getVisitGuide,
  listBookmarksWithDestinations,
  listNearbyFacilities,
} from '../../src/api/endpoints/explore';
import { Banner } from '../../src/components/Banner';
import { CategoryArt } from '../../src/components/CategoryArt';
import { Facilities } from '../../src/components/Facilities';
import { QueryBoundary } from '../../src/components/QueryBoundary';
import { TopBar } from '../../src/components/TopBar';
import { strings } from '../../src/strings';
import { fonts } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

type Readiness = {
  weather: { temp_max_c: number; rain_probability_pct: number } | null;
  medical_access: {
    access_score: number;
    level: string;
    nearest_facility: { name: string; distance_km: number; eta_min: number | null } | null;
  };
  meta?: { unavailable?: string[] };
  risk_factors: { code: string; level: string | null }[];
  checklist: string[];
  related_topics: { id: string; title: string }[];
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Frame "09 Kesiapan Berkunjung" di Figma: foto, judul, dua ubin cuaca dan akses
// kesehatan, daftar persiapan yang bisa dicentang, lalu catatan panduan umum.
export default function DestinationDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { ref, image, category } = useLocalSearchParams<{
    ref: string;
    image?: string;
    category?: string;
  }>();
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  const guideQuery = useQuery({
    queryKey: ['destinations', ref, 'visit-guide'],
    queryFn: () => getVisitGuide(ref),
  });
  const bookmarks = useQuery({
    queryKey: ['bookmarks', 'with-destinations'],
    queryFn: listBookmarksWithDestinations,
  });
  const saved = bookmarks.data?.data?.items?.find((b) => b.ref === ref);

  const toggleStar = async () => {
    try {
      if (saved?.id) await deleteBookmark(saved.id);
      else await addBookmark(ref);
    } finally {
      await queryClient.invalidateQueries({ queryKey: ['bookmarks', 'with-destinations'] });
      await queryClient.invalidateQueries({ queryKey: ['nearby-destinations'] });
    }
  };

  const guide = guideQuery.data?.data as
    { destination: { name: string; lat?: number; lon?: number } | null } | undefined;
  const lat = guide?.destination?.lat;
  const lon = guide?.destination?.lon;
  const located = lat != null && lon != null;
  const facilities = useQuery({
    queryKey: ['facilities', lat, lon],
    queryFn: () => listNearbyFacilities(lat!, lon!),
    enabled: located,
  });
  const star = (
    <Pressable
      onPress={toggleStar}
      accessibilityRole="button"
      accessibilityLabel={
        saved
          ? strings.explore.unstarPlace(guide?.destination?.name ?? '')
          : strings.explore.starPlace(guide?.destination?.name ?? '')
      }
      style={styles.star}
    >
      <Ionicons name="star-outline" size={24} color={saved ? theme.secondary : theme.ink} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <TopBar
        title={guide?.destination?.name ?? strings.visitGuide.title}
        onBack={() => router.back()}
        right={star}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <QueryBoundary query={guideQuery} empty={{ title: '' }} isEmpty={() => false}>
          {(env) => {
            const data = env.data as {
              destination: { name: string } | null;
              readiness: Readiness;
            };
            const readiness = data.readiness;
            return (
              <>
                {env.meta.partial ? <Banner kind="partial" text={strings.banner.partial} /> : null}
                <View style={[styles.photo, { backgroundColor: theme.sageSoft }]}>
                  {image ? (
                    <Image
                      source={{ uri: image }}
                      style={StyleSheet.absoluteFill}
                      contentFit="cover"
                      accessible={false}
                    />
                  ) : (
                    <CategoryArt category={category ?? ''} color={theme.sage} />
                  )}
                </View>
                <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
                  {strings.visitGuide.title}
                </Text>

                <View style={styles.tiles}>
                  <View style={[styles.tile, { backgroundColor: theme.secondarySoft }]}>
                    <Ionicons name="sunny-outline" size={22} color={theme.onSecondarySoft} />
                    <View>
                      <Text style={[styles.tileLabel, { color: theme.onSecondarySoft }]}>
                        {strings.visitGuide.weather}
                      </Text>
                      <Text style={[styles.tileValue, { color: theme.ink }]}>
                        {readiness.weather
                          ? `${readiness.weather.temp_max_c}°C • peluang hujan ${readiness.weather.rain_probability_pct}%`
                          : strings.visitGuide.weatherUnavailable}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.tile, { backgroundColor: theme.successSoft }]}>
                    <Ionicons name="medkit-outline" size={22} color={theme.success} />
                    <View>
                      <Text style={[styles.tileLabel, { color: theme.success }]}>
                        {strings.visitGuide.access}
                      </Text>
                      <Text style={[styles.tileValue, { color: theme.ink }]}>
                        {readiness.meta?.unavailable?.includes('facilities') &&
                        !readiness.medical_access.nearest_facility
                          ? strings.visitGuide.accessUnavailable
                          : strings.visitGuide.accessLevel(
                              cap(readiness.medical_access.level),
                              readiness.medical_access.access_score,
                            )}
                      </Text>
                    </View>
                  </View>
                </View>

                {readiness.checklist.length > 0 ? (
                  <>
                    <Text style={[styles.section, { color: theme.ink }]}>
                      {strings.visitGuide.checklist}
                    </Text>
                    <View
                      style={[
                        styles.list,
                        { backgroundColor: theme.surface, borderColor: theme.border },
                      ]}
                    >
                      {readiness.checklist.map((c, i) => {
                        const on = !!checked[i];
                        return (
                          <Pressable
                            key={i}
                            onPress={() => setChecked((prev) => ({ ...prev, [i]: !prev[i] }))}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: on }}
                            accessibilityLabel={c}
                            style={styles.item}
                          >
                            <View
                              style={[
                                styles.box,
                                on
                                  ? { backgroundColor: theme.primary, borderColor: theme.primary }
                                  : { borderColor: theme.outline },
                              ]}
                            >
                              {on ? (
                                <Ionicons name="checkmark" size={16} color={theme.onPrimary} />
                              ) : null}
                            </View>
                            <Text style={[styles.itemText, { color: theme.ink }]}>{c}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </>
                ) : null}

                <View style={styles.note}>
                  <Ionicons name="information-circle-outline" size={16} color={theme.muted} />
                  <Text style={[styles.noteText, { color: theme.muted }]}>
                    {strings.visitGuide.disclaimer}
                  </Text>
                </View>

                <Facilities
                  loading={located && (facilities.isPending || facilities.isFetching === true)}
                  failed={!located || facilities.isError === true}
                  partial={facilities.data?.partial === true}
                  items={facilities.data?.items ?? []}
                  onRetry={() => void (located ? facilities.refetch() : guideQuery.refetch())}
                />
              </>
            );
          }}
        </QueryBoundary>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  star: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, gap: 20 },
  photo: {
    height: 120,
    borderRadius: 20,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 32, marginTop: 20 },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 20 },
  tile: {
    flex: 1,
    height: 129,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 15,
    justifyContent: 'space-between',
  },
  tileLabel: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  tileValue: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, marginTop: 7 },
  section: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 24,
    marginTop: 20,
    marginBottom: 20,
  },
  list: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 16 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 22 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: { flex: 1, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 16, marginTop: 20 },
  noteText: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
});
