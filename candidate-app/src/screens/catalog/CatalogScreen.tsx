import React, { useCallback, useEffect, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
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

// Enable LayoutAnimation for Android
if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

const NATURAL_ANIMATION = {
  duration: 450,
  create: {
    type: LayoutAnimation.Types.spring,
    property: LayoutAnimation.Properties.opacity,
    springDamping: 0.8,
  },
  update: {
    type: LayoutAnimation.Types.spring,
    springDamping: 0.8,
  },
  delete: {
    type: LayoutAnimation.Types.spring,
    property: LayoutAnimation.Properties.opacity,
    springDamping: 0.8,
  },
};

export type CatalogScreenProps = {
  navigation?: any;
  route?: any;
};

type PlayerFilterOption = 'all' | '2' | '3-4' | '5+';
type DifficultyFilterOption = 'all' | 'easy' | 'medium' | 'hard';

const CATEGORIES: readonly { readonly key: string; readonly label: string; readonly icon: any; readonly color?: string }[] = [
  { key: 'all', label: 'همه', icon: 'grid-outline' },
  { key: 'گروهی', label: 'بازی گروهی', icon: 'people-outline', color: '#4ea1ff' },
  { key: 'مهارتی', label: 'بازی مهارتی', icon: 'flash-outline', color: '#3fb950' },
  { key: 'فکری', label: 'بازی فکری', icon: 'bulb-outline', color: '#d29922' },
  { key: 'تحرکی', label: 'بازی تحرکی', icon: 'fitness-outline', color: '#f85149' },
] as const;

function gamePlayerCountMatches(slug: string, option: PlayerFilterOption): boolean {
  if (option === 'all') return true;

  switch (slug) {
    case 'haft-sang':
    case 'gorgom-be-hava':
    case 'zoo':
      // 4+ players
      return option === '3-4' || option === '5+';

    case 'alak-dolak':
    case 'gol-ya-pooch':
    case 'lakko-dori':
      // 2+ players
      return option === '2' || option === '3-4' || option === '5+';

    case 'yeghol-doghol':
      // 2 to 6 players
      return option === '2' || option === '3-4' || option === '5+';

    case 'tab-bazi':
      // exactly 2 players
      return option === '2';

    default:
      return true;
  }
}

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

export function CatalogScreen({ navigation, route }: CatalogScreenProps): React.ReactElement {
  const [items, setItems] = useState<Game[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiError | null>(null);

  const [page, setPage] = useState<number>(DEFAULT_INITIAL_PAGE);
  const [total, setTotal] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Expanded Filter options states
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [selectedPlayers, setSelectedPlayers] = useState<PlayerFilterOption>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyFilterOption>('all');

  // Listen for navigation category parameters
  const routeCategory = route?.params?.category;
  useEffect(() => {
    if (routeCategory) {
      setSelectedCategory(routeCategory);
      // Clean up parameter so it doesn't get locked if user switches manually
      navigation?.setParams({ category: undefined });
    }
  }, [routeCategory, navigation]);

  const toggleFilters = () => {
    LayoutAnimation.configureNext(NATURAL_ANIMATION);
    setShowFilters(!showFilters);
  };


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

  // Filter loaded items by selected category, players count, and difficulty
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // 1. Category Filter
      if (selectedCategory !== 'all') {
        if (item.categoryConfig?.name !== selectedCategory) {
          return false;
        }
      }
      
      // 2. Player Count Filter
      if (selectedPlayers !== 'all') {
        if (!gamePlayerCountMatches(item.slug, selectedPlayers)) {
          return false;
        }
      }
      
      // 3. Difficulty Filter
      if (selectedDifficulty !== 'all') {
        const expectedName =
          selectedDifficulty === 'easy' ? 'آسان' :
          selectedDifficulty === 'medium' ? 'متوسط' :
          selectedDifficulty === 'hard' ? 'سخت' : '';
        if (item.difficultyConfig?.name !== expectedName) {
          return false;
        }
      }
      
      return true;
    });
  }, [items, selectedCategory, selectedPlayers, selectedDifficulty]);

  return (
    <View style={styles.container} testID="catalog-screen">
      {/* Search & Filter Controls */}
      <View style={styles.searchRow}>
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

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={toggleFilters}
          style={[styles.filterIconButton, (showFilters || selectedPlayers !== 'all' || selectedDifficulty !== 'all') && styles.filterIconButtonActive]}
          accessibilityRole="button"
          accessibilityLabel="فیلترهای بیشتر"
        >
          <Ionicons
            name={showFilters ? "funnel" : "funnel-outline"}
            size={20}
            color={showFilters || selectedPlayers !== 'all' || selectedDifficulty !== 'all' ? '#FFFFFF' : theme.colors.textPrimary}
          />
        </TouchableOpacity>
      </View>

      {/* Expandable Filter Panel */}
      {showFilters && (
        <View style={styles.expandedFiltersPanel}>
          {/* Player Count Filter */}
          <View style={styles.filterSection}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="people-outline" size={14} color={theme.colors.primary} />
              <Text style={styles.filterSectionTitle}>تعداد بازیکنان</Text>
            </View>
            <View style={styles.filterRow}>
              {[
                { key: 'all', label: 'همه' },
                { key: '2', label: '۲ نفر' },
                { key: '3-4', label: '۳-۴ نفر' },
                { key: '5+', label: '۵+ نفر' },
              ].map((option) => (
                <TouchableOpacity
                  key={option.key}
                  activeOpacity={0.8}
                  onPress={() => {
                    LayoutAnimation.configureNext(NATURAL_ANIMATION);
                    setSelectedPlayers(option.key as any);
                  }}
                  style={[
                    styles.subFilterPill,
                    selectedPlayers === option.key && styles.subFilterPillActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.subFilterText,
                      selectedPlayers === option.key && styles.subFilterTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Panel Divider */}
          <View style={styles.panelDivider} />

          {/* Difficulty Filter */}
          <View style={styles.filterSection}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="ribbon-outline" size={14} color={theme.colors.primary} />
              <Text style={styles.filterSectionTitle}>سطح دشواری</Text>
            </View>
            <View style={styles.filterRow}>
              {[
                { key: 'all', label: 'همه' },
                { key: 'easy', label: 'آسان' },
                { key: 'medium', label: 'متوسط' },
                { key: 'hard', label: 'سخت' },
              ].map((option) => (
                <TouchableOpacity
                  key={option.key}
                  activeOpacity={0.8}
                  onPress={() => {
                    LayoutAnimation.configureNext(NATURAL_ANIMATION);
                    setSelectedDifficulty(option.key as any);
                  }}
                  style={[
                    styles.subFilterPill,
                    selectedDifficulty === option.key && styles.subFilterPillActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.subFilterText,
                      selectedDifficulty === option.key && styles.subFilterTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* Category Pills Filter Row */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}
          style={[styles.filterScrollView, styles.flippedScrollView]}
        >
          {CATEGORIES.map((tag) => {
            const isSelected = selectedCategory === tag.key;
            const activeColor = tag.color || theme.colors.primary;
            return (
              <TouchableOpacity
                key={tag.key}
                activeOpacity={0.8}
                onPress={() => setSelectedCategory(tag.key)}
                style={[
                  styles.filterPill,
                  styles.flippedChild,
                  isSelected && {
                    backgroundColor: activeColor,
                    borderColor: activeColor,
                  },
                ]}
                testID={`filter-pill-${tag.key}`}
              >
                <View style={styles.pillContent}>
                  <Ionicons
                    name={tag.icon}
                    size={14}
                    color={isSelected ? '#FFFFFF' : theme.colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.filterPillText,
                      isSelected && styles.filterPillTextSelected,
                    ]}
                  >
                    {tag.label}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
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
  searchRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  searchBarContainer: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
  },
  searchIcon: {
    position: 'absolute',
    left: 12,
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
  filterIconButton: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: theme.colors.border,
  },
  filterIconButtonActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  expandedFiltersPanel: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.md,
  },
  filterSection: {
    alignItems: 'flex-end',
  },
  sectionHeaderRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    marginBottom: theme.spacing.sm,
  },
  filterSectionTitle: {
    fontSize: 12,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    textAlign: 'right',
  },
  filterRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  subFilterPill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  subFilterPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  subFilterText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.semibold,
  },
  subFilterTextActive: {
    color: '#FFFFFF',
  },
  panelDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
    width: '100%',
  },
  filterContainer: {
    marginBottom: theme.spacing.md,
  },
  filterScrollView: {},
  flippedScrollView: {
    transform: [{ scaleX: -1 }],
  },
  filterScrollContent: {
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.sm,
    flexDirection: 'row',
  },
  flippedChild: {
    transform: [{ scaleX: -1 }],
  },
  filterPill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  pillContent: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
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
