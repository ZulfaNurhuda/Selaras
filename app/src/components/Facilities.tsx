import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Facility } from '../api/endpoints/explore';
import { strings } from '../strings';
import { fonts } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

const TYPE_LABEL: Record<string, string> = {
  hospital: 'Rumah sakit',
  clinic: 'Klinik',
  puskesmas: 'Puskesmas',
  doctor: 'Dokter',
};

const distance = (km: number) => `${km.toFixed(1).replace('.', ',')} km`;

// Figma "09 Kesiapan Berkunjung" dan frame 15 sampai 18: memuat, ada data,
// benar-benar kosong, atau gagal. Bagian ini tidak pernah disembunyikan.
export function Facilities({
  loading,
  failed,
  partial,
  items,
  onRetry,
}: {
  loading: boolean;
  failed: boolean;
  partial: boolean;
  items: Facility[];
  onRetry: () => void;
}) {
  const theme = useTheme();
  // Kosong tetapi parsial berarti gagal diambil, bukan memang tidak ada.
  const broken = failed || (partial && items.length === 0);
  return (
    <>
      <Text accessibilityRole="header" style={[s.section, { color: theme.ink }]}>
        {strings.facilities.title}
      </Text>
      <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {loading ? (
          <View style={s.center}>
            <ActivityIndicator color={theme.primary} size="large" />
            <Text style={[s.loadingText, { color: theme.muted }]}>
              {strings.facilities.loading}
            </Text>
          </View>
        ) : broken || items.length === 0 ? (
          <View style={s.center}>
            <Ionicons name="medkit-outline" size={28} color={theme.muted} />
            <Text style={[s.message, { color: theme.ink }]}>
              {broken ? strings.facilities.failed : strings.facilities.empty}
            </Text>
            {broken ? (
              <Pressable
                onPress={onRetry}
                accessibilityRole="button"
                accessibilityLabel={strings.common.retry}
                style={[s.retry, { borderColor: theme.outline }]}
              >
                <Text style={[s.name, { color: theme.primary }]}>{strings.common.retry}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <>
            {items.slice(0, 5).map((f) => (
              <View key={f.id} style={s.row}>
                <Ionicons name="medkit-outline" size={22} color={theme.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={[s.name, { color: theme.ink }]}>{f.name}</Text>
                  <Text style={[s.meta, { color: theme.muted }]}>
                    {`${TYPE_LABEL[f.type] ?? f.type} · ${distance(f.distance_km)}`}
                  </Text>
                </View>
                {f.has_emergency ? (
                  <View style={[s.badge, { backgroundColor: theme.successSoft }]}>
                    <Text style={[s.badgeText, { color: theme.success }]}>UGD</Text>
                  </View>
                ) : null}
              </View>
            ))}
            {partial ? (
              <Text style={[s.meta, s.footer, { color: theme.muted }]}>
                {strings.facilities.partial}
              </Text>
            ) : null}
          </>
        )}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  section: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 24,
    marginTop: 18,
    marginBottom: 18,
  },
  card: { borderRadius: 20, borderWidth: 1, paddingVertical: 4 },
  center: { alignItems: 'center', gap: 12, padding: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  name: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  meta: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  loadingText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  message: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  footer: { paddingHorizontal: 16, paddingVertical: 10, marginTop: -5, marginBottom: 5 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  retry: {
    minHeight: 48,
    paddingHorizontal: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
