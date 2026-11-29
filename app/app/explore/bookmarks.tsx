import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { deleteBookmark, listBookmarksWithDestinations } from '../../src/api/endpoints/explore';
import { IconBadge } from '../../src/components/IconBadge';
import { Pressy } from '../../src/components/Pressy';
import { QueryBoundary } from '../../src/components/QueryBoundary';
import { Body } from '../../src/components/Screen';
import { strings } from '../../src/strings';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/useTheme';

export default function BookmarksScreen() {
  const theme = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['bookmarks', 'with-destinations'],
    queryFn: listBookmarksWithDestinations,
  });

  const [removeError, setRemoveError] = useState(false);
  const remove = async (id: string) => {
    setRemoveError(false);
    try {
      await deleteBookmark(id);
      queryClient.invalidateQueries({ queryKey: ['bookmarks', 'with-destinations'] });
    } catch {
      setRemoveError(true);
    }
  };

  return (
    <Body>
      <Stack.Screen options={{ headerShown: true, title: strings.explore.bookmarksTitle }} />
      {removeError ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.footnote, { color: theme.danger, marginBottom: spacing.md }]}
        >
          {strings.common.actionFailed}
        </Text>
      ) : null}
      <QueryBoundary
        query={query}
        empty={{ title: strings.explore.emptyBookmarks, icon: 'star-outline' }}
        isEmpty={(env) => env.data.items.length === 0}
      >
        {(env) => (
          <View>
            {env.data.items.map((b) => (
              <View
                key={b.id}
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 },
                ]}
              >
                <Pressy
                  onPress={() => b.destination && router.push(`/explore/${b.ref}`)}
                  style={styles.main}
                >
                  <IconBadge name="star" color={theme.onSecondarySoft} bg={theme.secondarySoft} />
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.headline, { color: theme.ink }]}>
                      {b.destination?.name ?? strings.explore.destinationGone}
                    </Text>
                    {b.destination ? (
                      <Text style={[typography.footnote, { color: theme.muted }]}>
                        {b.destination.region}
                      </Text>
                    ) : null}
                  </View>
                </Pressy>
                <Pressable
                  onPress={() => remove(b.id)}
                  accessibilityRole="button"
                  accessibilityLabel={strings.common.delete}
                  style={styles.removeButton}
                >
                  <Ionicons name="trash-outline" size={20} color={theme.danger} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </QueryBoundary>
    </Body>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    paddingLeft: spacing.lg,
    marginBottom: spacing.md,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  removeButton: { minWidth: 56, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
});
