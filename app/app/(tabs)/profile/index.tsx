import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { deleteAccount, getMe, logout as logoutRequest } from '../../../src/api/endpoints/auth';
import { ApiError } from '../../../src/api/errors';
import { Card } from '../../../src/components/Card';
import { Button } from '../../../src/components/Button';
import { Pressy } from '../../../src/components/Pressy';
import { InlineConfirm } from '../../../src/components/InlineConfirm';
import { QueryBoundary } from '../../../src/components/QueryBoundary';
import { Screen } from '../../../src/components/Screen';
import { clearRefreshToken, getRefreshToken } from '../../../src/lib/secure';
import { useSession } from '../../../src/lib/session';
import { strings } from '../../../src/strings';
import { fonts, spacing, typography } from '../../../src/theme/tokens';
import { useTheme } from '../../../src/theme/useTheme';

function Row({
  icon,
  label,
  onPress,
  tone = 'default',
  loading,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  tone?: 'default' | 'danger';
  loading?: boolean;
}) {
  const theme = useTheme();
  const danger = tone === 'danger';
  return (
    <Pressy
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.row}
    >
      <Ionicons name={icon} size={22} color={danger ? theme.danger : theme.primary} />
      <Text style={[typography.body, { color: danger ? theme.danger : theme.ink, flex: 1 }]}>
        {label}
      </Text>
      {!danger ? <Ionicons name="chevron-forward" size={20} color={theme.muted} /> : null}
    </Pressy>
  );
}

export default function ProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const setSignedOut = useSession((s) => s.setSignedOut);
  const [deleting, setDeleting] = useState(false);
  const [confirming, setConfirming] = useState<'signOut' | 'delete' | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const meQuery = useQuery({ queryKey: ['me'], queryFn: getMe });

  const handleLogout = async () => {
    const token = await getRefreshToken();
    if (token) await logoutRequest(token).catch(() => {});
    await clearRefreshToken();
    queryClient.clear();
    setSignedOut();
  };

  const performDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount();
      await clearRefreshToken();
      queryClient.clear();
      setSignedOut();
    } catch (e) {
      setDeleteError(
        e instanceof ApiError ? strings.profile.deleteBlocked : strings.common.unknownError,
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Screen tabbed gap={24} title={strings.profile.title}>
      <QueryBoundary query={meQuery} empty={{ title: '' }} isEmpty={() => false}>
        {(me) => (
          <Card style={styles.hero}>
            <View style={[styles.avatar, { backgroundColor: theme.primarySoft }]}>
              <Text style={[styles.initial, { color: theme.onPrimarySoft }]}>
                {(me.display_name || '?').charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: theme.ink }]}>{me.display_name}</Text>
              <Text style={[typography.callout, { color: theme.muted, marginTop: 2 }]}>
                {me.email}
              </Text>
            </View>
          </Card>
        )}
      </QueryBoundary>

      <Card style={{ marginTop: spacing.xl, paddingVertical: 0 }}>
        <Row
          icon="list-outline"
          label={strings.profile.quizHistory}
          onPress={() => router.push('/profile/quiz-history')}
        />
        <Row
          icon="bookmark-outline"
          label={strings.profile.myStars}
          onPress={() => router.push('/explore/bookmarks')}
        />
        <Row
          icon="log-out-outline"
          label={strings.profile.logout}
          onPress={() => setConfirming('signOut')}
        />
      </Card>

      {confirming === 'signOut' ? (
        <View style={{ marginTop: spacing.xl }}>
          <InlineConfirm
            message={strings.profile.logoutConfirm}
            confirmLabel={strings.profile.logoutYes}
            cancelLabel={strings.common.cancel}
            onConfirm={() => void handleLogout()}
            onCancel={() => setConfirming(null)}
          />
        </View>
      ) : null}

      {deleteError ? (
        <Text style={[typography.footnote, { color: theme.danger, marginTop: spacing.lg }]}>
          {deleteError}
        </Text>
      ) : null}
      <View style={{ marginTop: spacing.xl }}>
        {confirming === 'delete' ? (
          <InlineConfirm
            message={strings.profile.deleteConfirmBody}
            confirmLabel={strings.profile.deleteYes}
            cancelLabel={strings.common.cancel}
            onConfirm={() => void performDelete()}
            onCancel={() => setConfirming(null)}
            busy={deleting}
          />
        ) : (
          <Button
            title={strings.profile.deleteAccount}
            icon="trash-outline"
            variant="destructive"
            onPress={() => setConfirming('delete')}
          />
        )}
      </View>
      <Text style={[styles.caption, { color: theme.muted }]}>
        {strings.profile.deleteConfirmBody}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 0 },
  initial: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 32 },
  name: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 28 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, marginTop: 31 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56 },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 52 },
});
