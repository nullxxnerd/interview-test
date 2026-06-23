import React, { useCallback, useEffect, useState, useRef } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  ImageBackground,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import * as gamesApi from '../../api/games.api';
import * as watchHistoryApi from '../../api/watchHistory.api';
import type { ApiError, Game, WatchHistoryItem } from '../../api/types';
import { StateView } from '../../components/StateView';
import { Input } from '../../components/Input';
import { Badge } from '../../components/Badge';
import { RailCardSkeleton, HistoryRowSkeleton } from '../../components/SkeletonLoader';
import { toDisplayGame } from '../../utils/gameDisplay';
import theme from '../../theme/theme';
import { useAuthStore } from '../../store/authStore';
import { TodayCard } from '../../components/TodayCard';

const dndImage = { uri: 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=400' };
const partyGame2 = { uri: 'https://images.unsplash.com/photo-1606167668584-78701c57f13d?w=400' };
const partyGame3 = { uri: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=400' };
const partyGame4 = { uri: 'https://images.unsplash.com/photo-1585504198199-20277593b94f?w=400' };
const logoImg = require('../../assets/images/logo_wide.png');
const { width: screenWidth } = Dimensions.get('window');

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
  const user = useAuthStore((state) => state.user);

  const [selectedTag, setSelectedTag] = useState<string>('همه');
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [featuredGames, setFeaturedGames] = useState<Game[]>([]);
  const [continueWatching, setContinueWatching] = useState<WatchHistoryItem[]>([]);
  const [categoryGroups, setCategoryGroups] = useState<CategoryGroup[]>([]);
  const [searchResults, setSearchResults] = useState<Game[]>([]);

  useEffect(() => {
    setActiveSlideIndex(0);
  }, [selectedTag]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchLoading, setSearchLoading] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<ApiError | null>(null);

  const searchTimer = useRef<NodeJS.Timeout | null>(null);

  const getInitials = () => {
    if (!user || !user.phoneNumber) return 'AS';
    const phone = user.phoneNumber;
    if (phone.length >= 2) {
      return phone.slice(-2);
    }
    return 'AS';
  };

  const getPersianDate = () => {
    try {
      return new Date().toLocaleDateString('fa-IR', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      });
    } catch (e) {
      return 'امروز';
    }
  };

  const getGameBadges = (index: number) => {
    const badgeSets = [
      ['بازی گروهی', 'دورهمی', 'سنتی'],
      ['بازی دونفره', 'معمایی', 'فکری'],
      ['بازی گروهی', 'دورهمی', 'هیجانی'],
      ['بازی دونفره', 'تمرکزی', 'خانوادگی']
    ];
    return badgeSets[index % badgeSets.length];
  };

  const getGameImage = (index: number, badges: string[], thumbnail: string | null) => {
    if (badges.includes('دورهمی')) {
      const partyImages = [partyGame2, partyGame3, partyGame4];
      return partyImages[index % partyImages.length];
    }
    return thumbnail ? { uri: thumbnail } : dndImage;
  };

  const filteredFeaturedGames = featuredGames.filter((item, index) => {
    if (selectedTag === 'همه') return true;
    const badges = getGameBadges(index);
    return badges.includes(selectedTag);
  });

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

  const renderContinueWatchingItem = ({ item, index }: { item: WatchHistoryItem; index: number }) => {
    if (!item.video) return null;
    const duration = item.video.duration || 1;
    const progressPercent = Math.min(100, Math.round((item.progress / duration) * 100));

    // Resolve fallback image for continue watching video
    const badges = getGameBadges(index);
    const videoImage = item.video.thumbnail ? { uri: item.video.thumbnail } : getGameImage(index, badges, null);

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => navigateToPlayer(item.videoId)}
        style={styles.continueCard}
        testID={`discover-continue-${item.videoId}`}
      >
        <View style={styles.continueImageWrapper}>
          <Image source={videoImage} style={styles.continueImage} resizeMode="cover" />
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

  const getCategoryIcon = (name: string): keyof typeof Ionicons.glyphMap => {
    switch (name) {
      case 'گروهی': return 'people';
      case 'مهارتی': return 'flash';
      case 'فکری': return 'bulb';
      case 'تحرکی': return 'fitness';
      default: return 'game-controller';
    }
  };

  const renderCategoryRail = (group: CategoryGroup) => {
    return (
      <View key={group.name} style={styles.sectionContainer}>
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleContainer}>
            <Ionicons name={getCategoryIcon(group.name)} size={18} color={group.color || theme.colors.primary} />
            <Text style={styles.sectionHeader}>{group.label}</Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              navigation.navigate('CatalogTab', {
                screen: 'Catalog',
                params: { category: group.name }
              });
            }}
            style={styles.seeMoreButton}
            testID={`discover-see-more-${group.name}`}
          >
            <Text style={styles.seeMoreText}>مشاهده همه</Text>
            <Ionicons name="chevron-back" size={14} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>

        <FlatList
          data={group.games}
          keyExtractor={(item) => item.id}
          horizontal
          inverted
          showsHorizontalScrollIndicator={false}
          renderItem={({ item, index }) => {
            const display = toDisplayGame(item);
            const badges = getGameBadges(index);
            const gameImage = display.thumbnail ? { uri: display.thumbnail } : getGameImage(index, badges, null);

            // Mock price options for categories just like featured
            const priceOptions = ['۳۹,۰۰۰ تومان', '۵۹,۰۰۰ تومان', 'رایگان', '۷۹,۰۰۰ تومان'];
            const price = priceOptions[index % priceOptions.length];

            return (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => navigateToDetail(item)}
                style={styles.categoryCard}
                testID={`discover-category-${group.name}-${item.id}`}
              >
                <View style={styles.categoryImageWrapper}>
                  <Image source={gameImage} style={styles.categoryImage} resizeMode="cover" />
                  
                  {/* Player Count Tag */}
                  <View style={styles.cardImageBadgeRight}>
                    <Ionicons name="people" size={10} color="#FFFFFF" style={styles.badgeIconInline} />
                    <Text style={styles.cardImageBadgeText}>{display.playersLabel}</Text>
                  </View>

                  {/* Price Tag Overlay */}
                  <View style={[styles.cardImageBadgeLeft, price === 'رایگان' && styles.priceFreeBadge]}>
                    <Text style={styles.cardImageBadgeText}>{price}</Text>
                  </View>
                </View>

                <View style={styles.categoryCardBody}>
                  <Text style={styles.categoryCardTitle} numberOfLines={1}>
                    {display.title}
                  </Text>
                  
                  <View style={styles.categoryCardMeta}>
                    <Badge
                      label={display.category}
                      color={group.color}
                    />
                    
                    {display.difficulty ? (
                      <View style={styles.difficultyRow}>
                        <Ionicons name="ribbon" size={12} color={theme.colors.textSecondary} style={styles.badgeIconInline} />
                        <Text style={styles.difficultyText}>{display.difficulty}</Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.cardBuyButtonRow}>
                    <View style={[styles.cardBuyButton, price === 'رایگان' && styles.cardWatchButton]}>
                      <Ionicons
                        name={price === 'رایگان' ? "play" : "cart"}
                        size={12}
                        color="#FFFFFF"
                        style={styles.buttonIconInline}
                      />
                      <Text style={styles.cardBuyButtonText}>
                        {price === 'رایگان' ? 'تماشا' : 'خرید'}
                      </Text>
                    </View>
                  </View>
                </View>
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
      {/* Premium Header Row */}
      <View style={styles.todayHeader}>
        <View style={styles.todayHeaderRight}>
          <Image source={logoImg} style={styles.logoHeader} resizeMode="contain" />
          <Text style={styles.todaySubtitle}>بازی‌های دورهمی و سنتی</Text>
        </View>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.navigate('ProfileTab')}
          style={styles.avatarButton}
          testID="discover-profile-avatar"
        >
          {user?.avatar ? (
            <Image source={{ uri: user.avatar }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarInitials}>{getInitials()}</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* iOS Styled Search Bar */}
      <View style={styles.searchBarContainer}>
        <Input
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="جستجو..."
          textAlign="right"
          style={styles.searchInputiOS}
          inputStyle={styles.searchInputFieldiOS}
          returnKeyType="search"
          testID="discover-search-input"
        />
        <Ionicons
          name="search"
          size={16}
          color="#8E8E93"
          style={styles.searchIcon}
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
          <View style={{ flex: 1 }}>
            {/* Filter Pills Tag Row */}
            <View style={styles.filterContainer}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterScrollContent}
                style={styles.filterScrollView}
              >
                {['همه', 'بازی گروهی', 'بازی دونفره', 'دورهمی', 'معمایی'].map((tag) => (
                  <TouchableOpacity
                    key={tag}
                    activeOpacity={0.8}
                    onPress={() => setSelectedTag(tag)}
                    style={[
                      styles.filterPill,
                      selectedTag === tag && styles.filterPillSelected,
                    ]}
                    testID={`filter-pill-${tag}`}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        selectedTag === tag && styles.filterPillTextSelected,
                      ]}
                    >
                      {tag}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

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
              {/* Featured Section (Today Card Slider) */}
              {filteredFeaturedGames.length > 0 ? (
                <View style={styles.sliderSection}>
                  <FlatList
                    data={filteredFeaturedGames}
                    keyExtractor={(item) => item.id}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    inverted
                    snapToAlignment="center"
                    decelerationRate="fast"
                    onMomentumScrollEnd={(event) => {
                      const slideWidth = event.nativeEvent.layoutMeasurement.width || screenWidth;
                      const offset = event.nativeEvent.contentOffset.x;
                      const index = Math.round(offset / slideWidth);
                      setActiveSlideIndex(index);
                    }}
                    renderItem={({ item }) => {
                      const originalIndex = featuredGames.findIndex((g) => g.id === item.id);
                      const priceOptions = ['۳۹,۰۰۰ تومان', '۵۹,۰۰۰ تومان', '۷۹,۰۰۰ تومان', 'رایگان'];
                      const price = priceOptions[originalIndex % priceOptions.length];
                      const isPreOrder = originalIndex % 3 === 1;
                      const badges = getGameBadges(originalIndex);
                      const gameImage = getGameImage(originalIndex, badges, item.thumbnail);

                      return (
                        <View style={styles.todaySlideWrapper}>
                          <TodayCard
                            game={item}
                            onPress={(g) => navigateToDetail(g)}
                            price={price}
                            isPreOrder={isPreOrder}
                            badges={badges}
                            image={gameImage}
                            testID={`discover-featured-${item.id}`}
                          />
                        </View>
                      );
                    }}
                  />
                  {/* Pagination Dots */}
                  {filteredFeaturedGames.length > 1 && (
                    <View style={styles.paginationDotsContainer}>
                      {filteredFeaturedGames.map((_, idx) => (
                        <View
                          key={idx}
                          style={[
                            styles.paginationDot,
                            activeSlideIndex === idx && styles.paginationDotActive,
                          ]}
                        />
                      ))}
                    </View>
                  )}
                </View>
              ) : (
                selectedTag !== 'همه' && (
                  <View style={styles.emptyFeaturedContainer}>
                    <Text style={styles.emptyFeaturedText}>بازی در این دسته‌بندی یافت نشد.</Text>
                  </View>
                )
              )}

              {/* Continue Watching Section */}
              {continueWatching.length > 0 ? (
                <View style={styles.sectionContainer}>
                  <View style={styles.sectionHeaderRow}>
                    <View style={[styles.sectionTitleContainer, { marginRight: 0 }]}>
                      <Ionicons name="play-circle-outline" size={20} color={theme.colors.primary} />
                      <Text style={styles.sectionHeader}>ادامه تماشا</Text>
                    </View>
                  </View>
                  <FlatList
                    data={continueWatching}
                    keyExtractor={(item) => item.videoId}
                    horizontal
                    inverted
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
          </View>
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
  todayHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    backgroundColor: theme.colors.background,
  },
  todayHeaderRight: {
    alignItems: 'flex-end',
  },
  logoHeader: {
    width: 145,
    height: 48,
    alignSelf: 'flex-end',
  },
  todaySubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginTop: 4,
    textAlign: 'right',
  },
  avatarButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#D1D1D6',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
  },
  searchBarContainer: {
    position: 'relative',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    backgroundColor: theme.colors.background,
  },
  searchIcon: {
    position: 'absolute',
    left: theme.spacing.lg + 12,
    top: 11,
    zIndex: 1,
  },
  searchInputiOS: {
    marginBottom: 0,
    width: '100%',
  },
  searchInputFieldiOS: {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    paddingLeft: 36,
    height: 38,
    fontSize: 15,
    color: theme.colors.textPrimary,
    textAlign: 'right',
  },
  todayCard: {
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    borderRadius: 24,
    backgroundColor: theme.colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  cardImage: {
    width: '100%',
    height: 380,
    justifyContent: 'space-between',
  },
  cardImageRadius: {
    borderRadius: 24,
  },
  cardHeader: {
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  cardTag: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: theme.typography.weights.bold,
    textTransform: 'uppercase',
    marginBottom: 4,
    textAlign: 'right',
  },
  cardMainTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: theme.typography.weights.bold,
    lineHeight: 32,
    marginBottom: 6,
    textAlign: 'right',
  },
  cardSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    fontWeight: theme.typography.weights.medium,
    lineHeight: 18,
    textAlign: 'right',
  },
  cardBottomBanner: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    backgroundColor: 'rgba(26, 26, 34, 0.85)',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  bannerRight: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flex: 1,
  },
  appIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    marginLeft: 12,
    backgroundColor: theme.colors.surfaceElevated,
  },
  bannerTextContainer: {
    flex: 1,
    alignItems: 'flex-end',
    marginRight: 4,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: theme.typography.weights.bold,
    textAlign: 'right',
  },
  bannerSubtitle: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    marginTop: 2,
    textAlign: 'right',
  },
  bannerActionLink: {
    color: '#007AFF',
    fontSize: 11,
    fontWeight: theme.typography.weights.semibold,
    marginTop: 2,
    textAlign: 'right',
  },
  bannerLeft: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  getButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  getButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  inAppPurchases: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 8,
    marginTop: 2,
    textAlign: 'center',
  },
  contentContainer: {
    paddingBottom: theme.spacing.xxl,
  },
  sectionContainer: {
    marginTop: theme.spacing.xl,
  },
  sliderSection: {
    marginTop: theme.spacing.md,
  },
  todaySlideWrapper: {
    width: screenWidth,
  },
  paginationDotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    gap: 6,
  },
  paginationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D1D1D6',
  },
  paginationDotActive: {
    width: 16,
    backgroundColor: theme.colors.primary,
  },
  sectionHeader: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.bold,
    textAlign: 'right', // RTL
  },
  flatListRTL: {
    flexDirection: 'row',
  },
  listContentRTL: {
    paddingHorizontal: theme.spacing.lg,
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
    width: 160,
    height: 90,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
  },
  continueImage: {
    width: 160,
    height: 90,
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
  sectionHeaderRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  sectionTitleContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
  },
  seeMoreButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  seeMoreText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  badgeIconInline: {
    marginLeft: 2,
  },
  buttonIconInline: {
    marginLeft: 4,
  },
  categoryCard: {
    width: 160,
    marginLeft: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
  },
  categoryImageWrapper: {
    width: '100%',
    height: 90,
    position: 'relative',
    backgroundColor: theme.colors.surfaceElevated,
  },
  categoryImage: {
    width: '100%',
    height: '100%',
  },
  cardImageBadgeRight: {
    position: 'absolute',
    top: 6,
    right: 6,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  cardImageBadgeLeft: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  priceFreeBadge: {
    backgroundColor: theme.colors.success,
  },
  cardImageBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
  categoryCardBody: {
    padding: theme.spacing.sm,
    alignItems: 'flex-end',
  },
  categoryCardTitle: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: theme.typography.weights.bold,
    marginBottom: 4,
    textAlign: 'right',
  },
  categoryCardMeta: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
    width: '100%',
  },
  difficultyRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: '#F0F0F3',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  difficultyText: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  cardBuyButtonRow: {
    width: '100%',
    alignItems: 'stretch',
  },
  cardBuyButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.sm,
    paddingVertical: 6,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  cardWatchButton: {
    backgroundColor: theme.colors.accent,
  },
  cardBuyButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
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
  filterContainer: {
    paddingBottom: theme.spacing.sm,
    backgroundColor: theme.colors.background,
  },
  filterScrollView: {
    flexDirection: 'row',
  },
  filterScrollContent: {
    paddingHorizontal: theme.spacing.lg,
    flexDirection: 'row-reverse',
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E9E9EB',
    marginLeft: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterPillSelected: {
    backgroundColor: theme.colors.primary,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B6B80',
  },
  filterPillTextSelected: {
    color: '#FFFFFF',
  },
  emptyFeaturedContainer: {
    padding: theme.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFeaturedText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    fontWeight: theme.typography.weights.medium,
  },
});

export default DiscoverScreen;
