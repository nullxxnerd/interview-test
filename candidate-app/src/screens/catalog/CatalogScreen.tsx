import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import * as games from '../../api/games.api';
import type { ApiError, Game, Paginated } from '../../api/types';
import GameCard from '../../components/GameCard';
import StateView from '../../components/StateView';
import { GridCardSkeleton } from '../../components/SkeletonLoader';
import { Input } from '../../components/Input';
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
  if (!result) {
    return { items: [], total: null };
  }
  if (Array.isArray(result)) {
    return { items: result, total: null };
  }
  const items = Array.isArray(result.data) ? result.data : [];
  const total = typeof result?.total === 'number' ? result.total : null;
  return { items, total };
}

export function CatalogScreen({ navigation }: CatalogScreenProps): React.ReactElement {
  const [items, setItems] = useState<Game[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiError | null>(null);

  const [page, setPage] = useState<number>(DEFAULT_INITIAL_PAGE);
  const [total, setTotal] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const loadFirstPage = useCallback(async (query = '', isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const result = await games.list({
        page: DEFAULT_INITIAL_PAGE,
        limit: DEFAULT_PAGE_SIZE,
        search: query.trim() || undefined,
      });
      const { items: firstItems, total: firstTotal } = normalizeListResult(result);
      setItems(firstItems);
      setTotal(firstTotal);
      setPage(DEFAULT_INITIAL_PAGE);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
    }
  }, []);

  // Debounced search logic when query changes
  useEffect(() => {
    const timer = setTimeout(() => {
      void loadFirstPage(searchQuery);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery, loadFirstPage]);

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
      const result = await games.list({
        page: nextPage,
        limit: DEFAULT_PAGE_SIZE,
        search: searchQuery.trim() || undefined,
      });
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
  }, [loading, loadingMore, error, total, items.length, page, searchQuery]);

  const renderItem = useCallback(
    ({ item }: { item: Game }) => (
      <GameCard
        game={item}
        compact
        onPress={(game) => navigation?.navigate('GameDetail', { slugOrId: game.id })}
      />
    ),
    [navigation]
  );

  // Filter loaded items by selected category
  const filteredItems = useMemo(() => {
    if (selectedCategory === 'all') {
      return items;
    }
    return items.filter((item) => {
      return item.categoryConfig?.name === selectedCategory;
    });
  }, [items, selectedCategory]);

  return (
    <View style={styles.container} testID="catalog-screen">
      {/* iOS Styled Search Bar */}
      <View style={styles.searchBarContainer}>
        <Input
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="جستجوی بازی‌ها..."
          textAlign="right"
          style={styles.searchInputiOS}
          inputStyle={styles.searchInputFieldiOS}
          returnKeyType="search"
          testID="catalog-search-input"
        />
        <Ionicons
          name="search"
          size={16}
          color="#8E8E93"
          style={styles.searchIcon}
        />
      </View>

      {/* Category Pills Filter Row */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}
          style={styles.filterScrollView}
        >
          {[
            { key: 'all', label: 'همه' },
            { key: 'گروهی', label: 'بازی گروهی' },
            { key: 'مهارتی', label: 'بازی مهارتی' },
            { key: 'فکری', label: 'بازی فکری' },
            { key: 'تحرکی', label: 'بازی تحرکی' },
          ].map((tag) => (
            <TouchableOpacity
              key={tag.key}
              activeOpacity={0.8}
              onPress={() => setSelectedCategory(tag.key)}
              style={[
                styles.filterPill,
                selectedCategory === tag.key && styles.filterPillSelected,
              ]}
              testID={`filter-pill-${tag.key}`}
            >
              <Text
                style={[
                  styles.filterPillText,
                  selectedCategory === tag.key && styles.filterPillTextSelected,
                ]}
              >
                {tag.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* List content area */}
      <View style={{ flex: 1 }}>
        {/* Result count label */}
        {!loading && filteredItems.length > 0 && (
          <Text style={styles.resultCount}>
            {filteredItems.length} بازی یافت شد
          </Text>
        )}
        {loading ? (
          <FlatList
            data={[1, 2, 3, 4, 5, 6]}
            keyExtractor={(item) => String(item)}
            numColumns={2}
            renderItem={() => <GridCardSkeleton />}
            contentContainerStyle={styles.listContent}
            columnWrapperStyle={styles.columnWrapper}
          />
        ) : (
          <StateView
            loading={false}
            error={error}
            isEmpty={filteredItems.length === 0}
            emptyMessage="هیچ بازی با مشخصات مورد نظر یافت نشد."
            onRetry={() => loadFirstPage(searchQuery)}
          >
            <FlatList
              data={filteredItems}
              keyExtractor={(game) => game.id}
              numColumns={2}
              renderItem={renderItem}
              onEndReached={loadNextPage}
              onEndReachedThreshold={0.5}
              contentContainerStyle={styles.listContent}
              columnWrapperStyle={styles.columnWrapper}
              showsVerticalScrollIndicator={false}
              testID="catalog-list"
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadFirstPage(searchQuery, true)}
                  tintColor={theme.colors.primary}
                />
              }
              ListFooterComponent={
                loadingMore ? (
                  <View style={styles.loadingFooter}>
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                    <Text style={styles.loadingFooterText}>در حال بارگذاری...</Text>
                  </View>
                ) : null
              }
            />
          </StateView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  listContent: {
    paddingHorizontal: theme.spacing.sm,
    paddingBottom: theme.spacing.xxl,
  },
  columnWrapper: {
    justifyContent: 'space-between',
  },
  resultCount: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textMuted,
    textAlign: 'right',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xs,
  },
  loadingFooter: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  loadingFooterText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textMuted,
  },
  searchBarContainer: {
    position: 'relative',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  searchIcon: {
    position: 'absolute',
    left: theme.spacing.lg + 12,
    top: 14,
    zIndex: 1,
  },
  searchInputiOS: {
    marginBottom: 0,
    width: '100%',
  },
  searchInputFieldiOS: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1.5,
    borderRadius: theme.radius.md,
    paddingVertical: 8,
    paddingHorizontal: 12,
    paddingLeft: 36,
    height: 44,
    fontSize: 14,
    color: theme.colors.textPrimary,
    textAlign: 'right',
  },
  filterContainer: {
    marginBottom: theme.spacing.md,
  },
  filterScrollView: {
    flexDirection: 'row',
  },
  filterScrollContent: {
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.sm,
    flexDirection: 'row-reverse',
  },
  filterPill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterPillSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterPillText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: theme.typography.weights.semibold,
  },
  filterPillTextSelected: {
    color: '#FFFFFF',
  },
});

export default CatalogScreen;
