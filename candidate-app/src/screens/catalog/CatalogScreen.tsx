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
  Image,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import * as games from '../../api/games.api';
import { usersApi } from '../../api/users.api';
import type { ApiError, Game, Paginated } from '../../api/types';
import GameCard from '../../components/GameCard';
import StateView from '../../components/StateView';
import { GridCardSkeleton } from '../../components/SkeletonLoader';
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

const CATEGORIES = [
  { key: 'all', label: 'همه بازی‌ها', icon: 'grid-outline' },
  { key: 'party', label: 'بازی‌های دورهمی', icon: 'people-outline' },
  { key: 'couple', label: 'بازی‌های دونفره', icon: 'heart-outline' },
  { key: 'kids', label: 'بازی‌های کودکانه', icon: 'happy-outline' },
  { key: 'active', label: 'بازی‌های تحرکی', icon: 'fitness-outline' },
  { key: 'mind', label: 'بازی‌های فکری', icon: 'bulb-outline' },
  { key: 'skill', label: 'بازی‌های مهارتی', icon: 'flash-outline' },
] as const;

const logoImg = require('../../assets/images/logo_wide.png');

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

function mapRouteCategoryToKey(categoryName: string): string {
  switch (categoryName) {
    case 'گروهی': return 'party';
    case 'مهارتی': return 'skill';
    case 'فکری': return 'mind';
    case 'تحرکی': return 'active';
    default: return categoryName;
  }
}

function gameMatchesCategory(game: Game, categoryKey: string): boolean {
  if (categoryKey === 'all') return true;

  const slug = game.slug?.toLowerCase() || '';
  const categoryName = game.categoryConfig?.name || '';

  switch (categoryKey) {
    case 'party':
      return slug === 'haft-sang' || slug === 'gol-ya-pooch' || slug === 'zoo' || categoryName === 'گروهی';
    case 'couple':
      return slug === 'gol-ya-pooch' || slug === 'yeghol-doghol' || slug === 'tab-bazi';
    case 'kids':
      return slug === 'gorgom-be-hava' || slug === 'tab-bazi' || slug === 'yeghol-doghol' || slug === 'alak-dolak';
    case 'active':
      return slug === 'gorgom-be-hava' || slug === 'zoo' || slug === 'tab-bazi' || categoryName === 'تحرکی';
    case 'mind':
      return slug === 'gol-ya-pooch' || categoryName === 'فکری';
    case 'skill':
      return slug === 'alak-dolak' || slug === 'lakko-dori' || slug === 'yeghol-doghol' || categoryName === 'مهارتی';
    default:
      return false;
  }
}

function getCategoryDescription(key: string): string {
  switch (key) {
    case 'all': return 'لیست کامل تمامی بازی‌های سنتی و محلی';
    case 'party': return 'بازی‌های دسته‌جمعی و شاد برای جمع‌های خانوادگی و دوستانه';
    case 'couple': return 'بازی‌های جذاب رقابتی و تعاملی برای دو بازیکن';
    case 'kids': return 'بازی‌های ساده، آموزنده و پرنشاط مناسب کودکان';
    case 'active': return 'بازی‌های پرتحرک، فیزیکی و مناسب فضای باز';
    case 'mind': return 'بازی‌های فکری، تمرکزی و تقویت ذهن و استراتژی';
    case 'skill': return 'بازی‌های مهارتی، نیازمند هماهنگی دست و چشم و چابکی';
    default: return '';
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
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<Game[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiError | null>(null);

  const [page, setPage] = useState<number>(DEFAULT_INITIAL_PAGE);
  const [total, setTotal] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('none');
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);
  const [tokenBalance, setTokenBalance] = useState<number | null>(null);
  
  // Expanded Filter options states
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [selectedPlayers, setSelectedPlayers] = useState<PlayerFilterOption>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyFilterOption>('all');

  // Hide the native stack navigation header
  useEffect(() => {
    navigation?.setOptions({ headerShown: false });
  }, [navigation]);

  // Fetch token balance
  const fetchTokenBalance = useCallback(async () => {
    try {
      const res = await usersApi.tokenBalance();
      setTokenBalance(res.balance);
    } catch (e) {
      console.warn('Failed to fetch token balance', e);
    }
  }, []);

  // Fetch token balance on mount
  useEffect(() => {
    void fetchTokenBalance();
  }, [fetchTokenBalance]);

  // Listen for navigation category parameters
  const routeCategory = route?.params?.category;
  useEffect(() => {
    if (routeCategory) {
      const mappedKey = mapRouteCategoryToKey(routeCategory);
      setSelectedCategory(mappedKey);
      // Clean up parameter so it doesn't get locked if user switches manually
      navigation?.setParams({ category: undefined });
    }
  }, [routeCategory, navigation]);

  // Handle search triggers: directly open All games view if searching from Categories view
  useEffect(() => {
    if (searchQuery.trim().length > 0 && selectedCategory === 'none') {
      setSelectedCategory('all');
    }
  }, [searchQuery, selectedCategory]);

  const toggleFilters = () => {
    LayoutAnimation.configureNext(NATURAL_ANIMATION);
    setShowFilters(!showFilters);
  };

  const loadFirstPage = useCallback(async (query = '', isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
      void fetchTokenBalance();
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
  }, [fetchTokenBalance]);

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

  // Dynamic game count calculations
  const getGameCount = useCallback((categoryKey: string) => {
    if (categoryKey === 'all') return items.length;
    return items.filter(game => gameMatchesCategory(game, categoryKey)).length;
  }, [items]);

  // Filter loaded items by selected category, players count, and difficulty
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // 1. Category Filter
      if (!gameMatchesCategory(item, selectedCategory)) {
        return false;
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

  const getPlayerLabel = (option: PlayerFilterOption): string => {
    switch (option) {
      case '2': return '۲ نفر';
      case '3-4': return '۳-۴ نفر';
      case '5+': return '۵+ نفر';
      default: return '';
    }
  };

  const getDifficultyLabel = (option: DifficultyFilterOption): string => {
    switch (option) {
      case 'easy': return 'آسان';
      case 'medium': return 'متوسط';
      case 'hard': return 'سخت';
      default: return '';
    }
  };

  const showActiveFiltersRow = selectedPlayers !== 'all' || selectedDifficulty !== 'all';

  const renderCategoryCard = (tag: typeof CATEGORIES[number]) => {
    const gameCount = getGameCount(tag.key);
    return (
      <TouchableOpacity
        key={tag.key}
        activeOpacity={0.85}
        onPress={() => {
          LayoutAnimation.configureNext(NATURAL_ANIMATION);
          setSelectedCategory(tag.key);
        }}
        style={styles.categoryCard}
      >
        <View style={styles.categoryCardIconContainer}>
          <Ionicons name={tag.icon} size={24} color={theme.colors.primary} />
        </View>
        <View style={styles.categoryCardContent}>
          <View style={styles.categoryCardTitleRow}>
            <Text style={styles.categoryCardTitle}>{tag.label}</Text>
            <View style={styles.categoryCardCountBadge}>
              <Text style={styles.categoryCardCountText}>{gameCount} بازی</Text>
            </View>
          </View>
          <Text style={styles.categoryCardDesc}>
            {getCategoryDescription(tag.key)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container} testID="catalog-screen">
      {/* Brand Header */}
      <View style={[styles.brandHeader, { paddingTop: Math.max(insets.top, theme.spacing.md) }]}>
        <View style={styles.brandHeaderRight}>
          <Image source={logoImg} style={styles.logoHeader} resizeMode="contain" />
          <Text style={styles.brandSubtitle}>فهرست بازی‌های سنتی و دورهمی</Text>
        </View>
        <View style={styles.tokenBadge}>
          <Ionicons name="diamond" size={14} color="#D35F00" style={styles.tokenIcon} />
          <Text style={styles.tokenText}>
            {tokenBalance !== null ? `${tokenBalance} سکه` : '... سکه'}
          </Text>
        </View>
      </View>

      {/* Search & Filter Controls */}
      <View style={styles.searchRow}>
        <View style={styles.searchBarContainer}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="جستجوی بازی‌ها..."
            placeholderTextColor={theme.colors.textMuted}
            textAlign="right"
            style={[
              styles.searchInput,
              isSearchFocused && {
                borderColor: theme.colors.primary,
                borderBottomColor: theme.colors.primaryDark,
                backgroundColor: theme.colors.surface,
              }
            ]}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            returnKeyType="search"
            testID="catalog-search-input"
          />
          <Ionicons
            name="search"
            size={18}
            color={isSearchFocused ? theme.colors.primary : theme.colors.textMuted}
            style={styles.searchIcon}
          />
        </View>

        {selectedCategory !== 'none' && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={toggleFilters}
            style={[
              styles.filterIconButton,
              (showFilters || selectedPlayers !== 'all' || selectedDifficulty !== 'all') && {
                backgroundColor: theme.colors.primary,
                borderColor: theme.colors.primary,
                borderBottomColor: theme.colors.primaryDark,
              }
            ]}
            accessibilityRole="button"
            accessibilityLabel="فیلترهای بیشتر"
          >
            <Ionicons
              name={showFilters ? "funnel" : "funnel-outline"}
              size={20}
              color={showFilters || selectedPlayers !== 'all' || selectedDifficulty !== 'all' ? '#FFFFFF' : theme.colors.textPrimary}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Categories View or Games View switcher */}
      {selectedCategory === 'none' ? (
        <ScrollView
          contentContainerStyle={styles.categoriesContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadFirstPage('', true)}
              tintColor={theme.colors.primary}
            />
          }
        >
          <Text style={styles.categoriesSectionTitle}>دسته‌بندی بازی‌ها</Text>
          {CATEGORIES.map(renderCategoryCard)}
        </ScrollView>
      ) : (
        /* Games List View */
        <View style={{ flex: 1 }}>
          {/* Back Header & Switcher Row */}
          <View style={styles.listHeaderRow}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => {
                LayoutAnimation.configureNext(NATURAL_ANIMATION);
                setSelectedCategory('none');
              }}
              style={styles.backButton}
            >
              <Ionicons name="chevron-forward" size={16} color={theme.colors.primary} />
              <Text style={styles.backButtonText}>دسته‌بندی‌ها</Text>
            </TouchableOpacity>
            <Text style={styles.listTitle}>
              {CATEGORIES.find(c => c.key === selectedCategory)?.label || 'بازی‌ها'}
            </Text>
          </View>

          {/* Sub-Category Slider */}
          <View style={styles.filterContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterScrollContent}
              style={[styles.filterScrollView, styles.flippedScrollView]}
            >
              {CATEGORIES.map((tag) => {
                const isSelected = selectedCategory === tag.key;
                return (
                  <TouchableOpacity
                    key={tag.key}
                    activeOpacity={0.8}
                    onPress={() => {
                      LayoutAnimation.configureNext(NATURAL_ANIMATION);
                      setSelectedCategory(tag.key);
                    }}
                    style={[
                      styles.filterPill,
                      styles.flippedChild,
                      isSelected ? {
                        backgroundColor: theme.colors.primary,
                        borderColor: theme.colors.primary,
                        borderBottomColor: theme.colors.primaryDark,
                        borderBottomWidth: 0,
                        marginTop: 4,
                        marginBottom: 0,
                      } : {
                        borderColor: theme.colors.border,
                        borderBottomColor: '#D2D2D9',
                        marginTop: 0,
                        marginBottom: 4,
                      }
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
                  ].map((option) => {
                    const isPillSelected = selectedPlayers === option.key;
                    return (
                      <TouchableOpacity
                        key={option.key}
                        activeOpacity={0.8}
                        onPress={() => {
                          LayoutAnimation.configureNext(NATURAL_ANIMATION);
                          setSelectedPlayers(option.key as any);
                        }}
                        style={[
                          styles.subFilterPill,
                          isPillSelected ? {
                            backgroundColor: theme.colors.primary,
                            borderColor: theme.colors.primary,
                            borderBottomWidth: 0,
                            borderBottomColor: 'transparent',
                            marginTop: 4,
                            marginBottom: 0,
                          } : {
                            borderColor: theme.colors.border,
                            borderBottomColor: '#D2D2D9',
                            marginTop: 0,
                            marginBottom: 4,
                          }
                        ]}
                      >
                        <Text
                          style={[
                            styles.subFilterText,
                            isPillSelected && styles.subFilterTextActive,
                          ]}
                        >
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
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
                  ].map((option) => {
                    const isPillSelected = selectedDifficulty === option.key;
                    return (
                      <TouchableOpacity
                        key={option.key}
                        activeOpacity={0.8}
                        onPress={() => {
                          LayoutAnimation.configureNext(NATURAL_ANIMATION);
                          setSelectedDifficulty(option.key as any);
                        }}
                        style={[
                          styles.subFilterPill,
                          isPillSelected ? {
                            backgroundColor: theme.colors.primary,
                            borderColor: theme.colors.primary,
                            borderBottomWidth: 0,
                            borderBottomColor: 'transparent',
                            marginTop: 4,
                            marginBottom: 0,
                          } : {
                            borderColor: theme.colors.border,
                            borderBottomColor: '#D2D2D9',
                            marginTop: 0,
                            marginBottom: 4,
                          }
                        ]}
                      >
                        <Text
                          style={[
                            styles.subFilterText,
                            isPillSelected && styles.subFilterTextActive,
                          ]}
                        >
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Clear Filters Helper Button Inside Panel */}
              {showActiveFiltersRow && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    LayoutAnimation.configureNext(NATURAL_ANIMATION);
                    setSelectedPlayers('all');
                    setSelectedDifficulty('all');
                  }}
                  style={styles.clearFiltersButton}
                >
                  <Ionicons name="trash-outline" size={14} color={theme.colors.error} />
                  <Text style={styles.clearFiltersText}>پاک کردن همه فیلترها</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Active Filters Summary Row */}
          {showActiveFiltersRow && (
            <View style={styles.activeFiltersRow}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.activeFiltersScroll}
                style={styles.flippedScrollView}
              >
                {selectedPlayers !== 'all' && (
                  <View style={[styles.activeFilterChip, styles.flippedChild]}>
                    <Text style={styles.activeFilterChipText}>
                      بازیکن: {getPlayerLabel(selectedPlayers)}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        LayoutAnimation.configureNext(NATURAL_ANIMATION);
                        setSelectedPlayers('all');
                      }}
                      style={styles.activeFilterCloseButton}
                    >
                      <Ionicons name="close-circle" size={16} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                )}
                {selectedDifficulty !== 'all' && (
                  <View style={[styles.activeFilterChip, styles.flippedChild]}>
                    <Text style={styles.activeFilterChipText}>
                      دشواری: {getDifficultyLabel(selectedDifficulty)}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        LayoutAnimation.configureNext(NATURAL_ANIMATION);
                        setSelectedDifficulty('all');
                      }}
                      style={styles.activeFilterCloseButton}
                    >
                      <Ionicons name="close-circle" size={16} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                )}
                <TouchableOpacity
                  onPress={() => {
                    LayoutAnimation.configureNext(NATURAL_ANIMATION);
                    setSelectedPlayers('all');
                    setSelectedDifficulty('all');
                  }}
                  style={[styles.activeFiltersClearAll, styles.flippedChild]}
                >
                  <Text style={styles.activeFiltersClearAllText}>حذف همه</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          )}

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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  brandHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1.5,
    borderBottomColor: theme.colors.border,
  },
  brandHeaderRight: {
    alignItems: 'flex-end',
  },
  logoHeader: {
    width: 130,
    height: 40,
    alignSelf: 'flex-end',
  },
  brandSubtitle: {
    fontSize: 10,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.textSecondary,
    marginTop: 2,
    textAlign: 'right',
  },
  tokenBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: '#FFE9D6',
    borderColor: '#FFC593',
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderRadius: theme.radius.round,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 4,
  },
  tokenIcon: {
    marginLeft: 2,
  },
  tokenText: {
    fontSize: 11,
    fontWeight: theme.typography.weights.bold,
    color: '#D35F00',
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
    zIndex: 1,
  },
  searchInput: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderRadius: theme.radius.md,
    paddingVertical: 8,
    paddingHorizontal: 12,
    paddingRight: 12,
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
    borderBottomWidth: 3.5,
    borderColor: theme.colors.border,
    borderBottomColor: '#D2D2D9',
  },
  categoriesContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  categoriesSectionTitle: {
    fontSize: 14,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    marginVertical: theme.spacing.md,
    textAlign: 'right',
  },
  categoryCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderBottomWidth: 5,
    borderColor: theme.colors.border,
    borderBottomColor: '#D2D2D9',
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  categoryCardIconContainer: {
    width: 46,
    height: 46,
    borderRadius: theme.radius.md,
    backgroundColor: '#FFE9D6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryCardContent: {
    flex: 1,
    alignItems: 'flex-end',
  },
  categoryCardTitleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  categoryCardTitle: {
    fontSize: 14,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  categoryCardCountBadge: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  categoryCardCountText: {
    fontSize: 11,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textSecondary,
  },
  categoryCardDesc: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 4,
    textAlign: 'right',
    lineHeight: 16,
  },
  listHeaderRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  backButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
  },
  backButtonText: {
    fontSize: 12,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.primary,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  expandedFiltersPanel: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderBottomWidth: 4.5,
    borderColor: theme.colors.border,
    borderBottomColor: '#D2D2D9',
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
    borderWidth: 1.5,
  },
  subFilterText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.bold,
  },
  subFilterTextActive: {
    color: '#FFFFFF',
  },
  clearFiltersButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    backgroundColor: '#FFEAEA',
    borderColor: '#FFC5C5',
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderBottomColor: '#FFB3B3',
    gap: 6,
    marginTop: theme.spacing.xs,
  },
  clearFiltersText: {
    fontSize: 12,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.error,
  },
  panelDivider: {
    height: 1.5,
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
    height: 42,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 4.5,
    justifyContent: 'center',
  },
  pillContent: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 6,
  },
  filterPillText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: theme.typography.weights.bold,
  },
  filterPillTextSelected: {
    color: '#FFFFFF',
  },
  activeFiltersRow: {
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  activeFiltersScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  activeFilterChip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderBottomColor: '#D2D2D9',
    borderRadius: theme.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 6,
  },
  activeFilterChipText: {
    fontSize: 11,
    color: theme.colors.textPrimary,
    fontWeight: theme.typography.weights.bold,
  },
  activeFilterCloseButton: {
    padding: 2,
  },
  activeFiltersClearAll: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    justifyContent: 'center',
    height: 32,
  },
  activeFiltersClearAllText: {
    fontSize: 11,
    color: theme.colors.error,
    fontWeight: theme.typography.weights.bold,
  },
});

export default CatalogScreen;
