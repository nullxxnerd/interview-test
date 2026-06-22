import React, { useCallback, useEffect, useState, useRef } from 'react';
import {
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import * as gamesApi from '../../api/games.api';
import * as watchHistoryApi from '../../api/watchHistory.api';
import type { ApiError, Game, WatchHistoryItem } from '../../api/types';
import { StateView } from '../../components/StateView';
import { Input } from '../../components/Input';
import { Badge } from '../../components/Badge';
import { RailCardSkeleton, HistoryRowSkeleton } from '../../components/SkeletonLoader';
import { toDisplayGame } from '../../utils/gameDisplay';
import theme from '../../theme/theme';

export type DiscoverScreenProps = {
  navigation: any;
};

type CategoryGroup = {
  name: string;
  label: string;
  color: string;
  games: Game[];
};

export function DiscoverScreen({ navigation }: DiscoverScreenProps): React.ReactElement {
  const [featuredGames, setFeaturedGames] = useState<Game[]>([]);
  const [continueWatching, setContinueWatching] = useState<WatchHistoryItem[]>([]);
  const [categoryGroups, setCategoryGroups] = useState<CategoryGroup[]>([]);
  const [searchResults, setSearchResults] = useState<Game[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchLoading, setSearchLoading] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<ApiError | null>(null);

  const searchTimer = useRef<NodeJS.Timeout | null>(null);

  // Group games by their category configurations.
  const groupGamesByCategory = (allGames: Game[]): CategoryGroup[] => {
    const groupsMap = new Map<string, CategoryGroup>();

    allGames.forEach((game) => {
      const config = game.categoryConfig;
      if (!config) return;

      const name = String(config.name || 'Other');
      const label = String(config.label || name);
      const color = String(config.color || theme.colors.secondary);

      if (!groupsMap.has(name)) {
        groupsMap.set(name, { name, label, color, games: [] });
      }
      groupsMap.get(name)!.games.push(game);
    });

    return Array.from(groupsMap.values());
  };

  const loadDashboardData = useCallback(async (isRefresh = false) => {
    if (!isRefresh) {
      setLoading(true);
    }
    setError(null);
    try {
      // Parallel fetch featured games, watch history, and all games (to group by category).
      const [featRes, historyRes, allGamesRes] = await Promise.all([
        gamesApi.featured(),
        watchHistoryApi.list(),
        gamesApi.list({ limit: 100 }), // Get enough games to categorize
      ]);

      setFeaturedGames(featRes);

      // Filter continue watching items that have progress and are not fully finished.
      const ongoing = historyRes.filter((item) => {
        const duration = item.video?.duration || 0;
        return duration > 0 && item.progress > 0 && item.progress < duration;
      });
      setContinueWatching(ongoing);

      const normalizedGames = Array.isArray(allGamesRes)
        ? allGamesRes
        : allGamesRes.data || [];
      setCategoryGroups(groupGamesByCategory(normalizedGames));
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  // Debounced search logic.
  useEffect(() => {
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
    }

    const query = searchQuery.trim();
    if (!query) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    setSearchLoading(true);
    setSearchError(null);

    searchTimer.current = setTimeout(async () => {
      try {
        const results = await gamesApi.list({ search: query, limit: 20 });
        const normalized = Array.isArray(results) ? results : results.data || [];
        setSearchResults(normalized);
      } catch (err) {
        setSearchError(err as ApiError);
      } finally {
        setSearchLoading(false);
      }
    }, 500); // 500ms debounce delay

    return () => {
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
      }
    };
  }, [searchQuery]);

  const handleRefresh = () => {
    setRefreshing(true);
    void loadDashboardData(true);
  };

  const navigateToDetail = (game: Game) => {
    navigation.navigate('GameDetail', { slugOrId: game.id });
  };

  const navigateToPlayer = (videoId: string) => {
    navigation.navigate('VideoPlayer', { videoId });
  };

  const renderGameRailItem = ({ item }: { item: Game }) => {
    const display = toDisplayGame(item);
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => navigateToDetail(item)}
        style={styles.railCard}
        testID={`discover-featured-${item.id}`}
      >
        {display.thumbnail ? (
          <Image source={{ uri: display.thumbnail }} style={styles.railImage} />
        ) : (
          <View style={[styles.railImage, styles.imagePlaceholder]} />
        )}
        <View style={styles.railCardOverlay}>
          <Text style={styles.railTitle} numberOfLines={1}>
            {display.title}
          </Text>
          {display.category ? (
            <Badge
              label={display.category}
              color={item.categoryConfig?.color as string}
            />
          ) : null}
        </View>
      </TouchableOpacity>
    );
  };

  const renderContinueWatchingItem = ({ item }: { item: WatchHistoryItem }) => {
    if (!item.video) return null;
    const duration = item.video.duration || 1;
    const progressPercent = Math.min(100, Math.round((item.progress / duration) * 100));

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => navigateToPlayer(item.videoId)}
        style={styles.continueCard}
        testID={`discover-continue-${item.videoId}`}
      >
        <View style={styles.continueImageWrapper}>
          {item.video.thumbnail ? (
            <Image source={{ uri: item.video.thumbnail }} style={styles.continueImage} />
          ) : (
            <View style={[styles.continueImage, styles.imagePlaceholder]} />
          )}
          {/* Progress Bar */}
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>
        <Text style={styles.continueTitle} numberOfLines={1}>
          {item.video.title}
        </Text>
        <Text style={styles.continueProgressText}>
          %{progressPercent} تماشا شده
        </Text>
      </TouchableOpacity>
    );
  };

  const renderCategoryRail = (group: CategoryGroup) => {
    return (
      <View key={group.name} style={styles.sectionContainer}>
        <Text style={styles.sectionHeader}>{group.label}</Text>
        <FlatList
          data={group.games}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => {
            const display = toDisplayGame(item);
            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => navigateToDetail(item)}
                style={styles.categoryCard}
                testID={`discover-category-${group.name}-${item.id}`}
              >
                {display.thumbnail ? (
                  <Image source={{ uri: display.thumbnail }} style={styles.categoryImage} />
                ) : (
                  <View style={[styles.categoryImage, styles.imagePlaceholder]} />
                )}
                <Text style={styles.categoryCardTitle} numberOfLines={1}>
                  {display.title}
                </Text>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={styles.listContentRTL}
          style={styles.flatListRTL}
        />
      </View>
    );
  };

  const isSearchActive = searchQuery.trim().length > 0;

  return (
    <View style={styles.container} testID="discover-screen">
      {/* Header Search Bar */}
      <View style={styles.header}>
        <Input
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="جستجوی بازی‌ها..."
          textAlign="right"
          style={styles.searchInput}
          returnKeyType="search"
          testID="discover-search-input"
        />
      </View>

      {isSearchActive ? (
        <StateView
          loading={searchLoading}
          error={searchError}
          isEmpty={!searchLoading && searchResults.length === 0}
          emptyMessage="بازی با این عنوان یافت نشد."
        >
          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.searchList}
            renderItem={({ item }) => {
              const display = toDisplayGame(item);
              return (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => navigateToDetail(item)}
                  style={styles.searchRow}
                  testID={`search-result-${item.id}`}
                >
                  {display.thumbnail ? (
                    <Image source={{ uri: display.thumbnail }} style={styles.searchRowImage} />
                  ) : (
                    <View style={[styles.searchRowImage, styles.imagePlaceholder]} />
                  )}
                  <View style={styles.searchRowBody}>
                    <Text style={styles.searchRowTitle}>{display.title}</Text>
                    {display.category ? (
                      <Badge
                        label={display.category}
                        color={item.categoryConfig?.color as string}
                      />
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        </StateView>
      ) : (
        <StateView loading={loading} error={error} onRetry={loadDashboardData}>
          <ScrollView
            contentContainerStyle={styles.contentContainer}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={theme.colors.primary}
              />
            }
          >
            {/* Featured Section */}
            {featuredGames.length > 0 ? (
              <View style={styles.featuredContainer}>
                <Text style={styles.sectionHeader}>پیشنهادهای ویژه</Text>
                <FlatList
                  data={featuredGames}
                  keyExtractor={(item) => item.id}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  renderItem={renderGameRailItem}
                  contentContainerStyle={styles.listContentRTL}
                  style={styles.flatListRTL}
                />
              </View>
            ) : null}

            {/* Continue Watching Section */}
            {continueWatching.length > 0 ? (
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionHeader}>ادامه تماشا</Text>
                <FlatList
                  data={continueWatching}
                  keyExtractor={(item) => item.videoId}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  renderItem={renderContinueWatchingItem}
                  contentContainerStyle={styles.listContentRTL}
                  style={styles.flatListRTL}
                />
              </View>
            ) : null}

            {/* Category Groups */}
            {categoryGroups.map(renderCategoryRail)}
          </ScrollView>
        </StateView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
    backgroundColor: theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  searchInput: {
    marginBottom: 0,
  },
  contentContainer: {
    paddingBottom: theme.spacing.xxl,
  },
  sectionContainer: {
    marginTop: theme.spacing.xl,
  },
  featuredContainer: {
    marginTop: theme.spacing.md,
  },
  sectionHeader: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.bold,
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    textAlign: 'right', // RTL
  },
  flatListRTL: {
    flexDirection: 'row',
  },
  listContentRTL: {
    paddingHorizontal: theme.spacing.lg,
    flexDirection: 'row-reverse', // Flow cards right-to-left
  },
  imagePlaceholder: {
    backgroundColor: theme.colors.surfaceElevated,
  },
  railCard: {
    width: 280,
    aspectRatio: 16 / 9,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    marginLeft: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  railImage: {
    width: '100%',
    height: '100%',
  },
  railCardOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: theme.spacing.md,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'flex-end', // RTL content alignment
  },
  railTitle: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    marginBottom: theme.spacing.xs,
  },
  continueCard: {
    width: 160,
    marginLeft: theme.spacing.md,
  },
  continueImageWrapper: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
  },
  continueImage: {
    width: '100%',
    height: '100%',
  },
  progressBarBg: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  continueTitle: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.semibold,
    marginTop: theme.spacing.xs,
    textAlign: 'right', // RTL
  },
  continueProgressText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.sizes.xs,
    marginTop: 2,
    textAlign: 'right', // RTL
  },
  categoryCard: {
    width: 140,
    marginLeft: theme.spacing.md,
  },
  categoryImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
  },
  categoryCardTitle: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    marginTop: theme.spacing.xs,
    textAlign: 'right', // RTL
  },
  searchList: {
    padding: theme.spacing.lg,
  },
  searchRow: {
    flexDirection: 'row-reverse', // RTL row layout
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchRowImage: {
    width: 100,
    aspectRatio: 16 / 9,
  },
  searchRowBody: {
    flex: 1,
    padding: theme.spacing.sm,
    justifyContent: 'center',
    alignItems: 'flex-end', // RTL content alignment
  },
  searchRowTitle: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
    marginBottom: theme.spacing.xs,
  },
});

export default DiscoverScreen;
