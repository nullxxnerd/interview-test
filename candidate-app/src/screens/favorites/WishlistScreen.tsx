import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { favoritesApi } from '@/api/favorites.api';
import type { ApiError, Game } from '@/api/types';
import { GameCard } from '@/components/GameCard';
import { StateView } from '@/components/StateView';
import { GameCardSkeleton } from '@/components/SkeletonLoader';
import theme from '@/theme/theme';

export type WishlistScreenProps = {
  navigation: any;
};

export function WishlistScreen({
  navigation,
}: WishlistScreenProps): React.ReactElement {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await favoritesApi.wishlist();
      setGames(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePress = useCallback(
    (game: Game) => {
      navigation?.navigate?.('GameDetail', { slugOrId: game.id });
    },
    [navigation]
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <FlatList
          data={[1, 2, 3]}
          keyExtractor={(item) => String(item)}
          renderItem={() => <GameCardSkeleton />}
          contentContainerStyle={styles.listContent}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StateView
        loading={false}
        error={error}
        isEmpty={games.length === 0}
        emptyMessage="لیست خرید شما خالی است."
        onRetry={load}
      >
        <FlatList
          testID="wishlist-list"
          data={games}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <GameCard game={item} onPress={handlePress} />
          )}
          contentContainerStyle={styles.listContent}
        />
      </StateView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  listContent: {
    padding: theme.spacing.lg,
  },
});

export default WishlistScreen;
