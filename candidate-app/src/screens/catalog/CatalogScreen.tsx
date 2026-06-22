import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import * as games from '../../api/games.api';
import type { ApiError, Game, Paginated } from '../../api/types';
import GameCard from '../../components/GameCard';
import StateView from '../../components/StateView';
import { GameCardSkeleton } from '../../components/SkeletonLoader';
import { DEFAULT_INITIAL_PAGE, DEFAULT_PAGE_SIZE } from '../../config';
import { appendPage } from '../../utils/pagination';
import theme from '../../theme/theme';

export type CatalogScreenProps = {
  navigation?: {
    navigate: (screen: string, params?: Record<string, unknown>) => void;
  };
};

function normalizeListResult(result: Paginated<Game> | Game[]): {
  items: Game[];
  total: number | null;
} {
  if (Array.isArray(result)) {
    return { items: result, total: null };
  }
  return { items: result.data, total: result.total };
}

export function CatalogScreen({ navigation }: CatalogScreenProps): React.ReactElement {
  const [items, setItems] = useState<Game[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiError | null>(null);

  const [page, setPage] = useState<number>(DEFAULT_INITIAL_PAGE);
  const [total, setTotal] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  const loadFirstPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await games.list({
        page: DEFAULT_INITIAL_PAGE,
        limit: DEFAULT_PAGE_SIZE,
      });
      const { items: firstItems, total: firstTotal = null } = normalizeListResult(result);
      setItems(firstItems);
      setTotal(firstTotal);
      setPage(DEFAULT_INITIAL_PAGE);
      setLoading(false);
    } catch (err) {
      setError(err as ApiError);
    }
  }, []);

  useEffect(() => {
    void loadFirstPage();
  }, [loadFirstPage]);

  const loadNextPage = useCallback(async () => {
    if (loading || loadingMore || error) {
      return;
    }
    if (total !== null && items.length >= total) {
      return;
    }

    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const result = await games.list({ page: nextPage, limit: DEFAULT_PAGE_SIZE });
      const { items: pageItems, total: pageTotal } = normalizeListResult(result);

      if (pageItems.length === 0) {
        if (pageTotal !== null) {
          setTotal(pageTotal);
        }
        return;
      }

      setItems((prev) => appendPage(prev, pageItems));
      setPage(nextPage);
      if (pageTotal !== null) {
        setTotal(pageTotal);
      }
    } catch {
      // Best-effort pagination
    } finally {
      setLoadingMore(false);
    }
  }, [loading, loadingMore, error, total, items.length, page]);

  const renderItem = useCallback(
    ({ item }: { item: Game }) => (
      <GameCard
        game={item}
        onPress={(game) => navigation?.navigate('GameDetail', { slugOrId: game.id })}
      />
    ),
    [navigation]
  );

  const data = items;

  // Show pulsing skeletons when initial load is in progress.
  if (loading) {
    return (
      <View style={styles.container}>
        <FlatList
          data={[1, 2, 3, 4]}
          keyExtractor={(item) => String(item)}
          renderItem={() => <GameCardSkeleton />}
          contentContainerStyle={styles.listContent}
        />
      </View>
    );
  }

  return (
    <View style={styles.container} testID="catalog-screen">
      <StateView
        loading={false} // Loading handled by custom skeletons above
        error={error}
        isEmpty={data.length === 0}
        emptyMessage="هیچ بازی برای نمایش وجود ندارد."
        onRetry={loadFirstPage}
      >
        <FlatList
          data={data}
          keyExtractor={(game) => game.id}
          renderItem={renderItem}
          onEndReached={loadNextPage}
          onEndReachedThreshold={0.5}
          contentContainerStyle={styles.listContent}
          testID="catalog-list"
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

export default CatalogScreen;
