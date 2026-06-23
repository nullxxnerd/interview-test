import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import * as favorites from '../../api/favorites.api';
import * as games from '../../api/games.api';
import * as users from '../../api/users.api';
import type { ApiError, Video } from '../../api/types';
import StateView from '../../components/StateView';
import { Badge } from '../../components/Badge';
import { toDisplayGame } from '../../utils/gameDisplay';
import {
  optimisticToggle,
  revert,
  type FavoritableGame,
} from '../../utils/favoritesReducer';
import theme from '../../theme/theme';
import useAuthStore from '../../store/authStore';

export type GameDetailScreenParams = { slugOrId: string };

type LooseRoute = { params?: { slugOrId?: string } };

export type GameDetailScreenProps = {
  route?: LooseRoute;
  navigation?: any;
};

export function GameDetailScreen({ route, navigation }: GameDetailScreenProps): React.ReactElement {
  const slugOrId = route?.params?.slugOrId ?? '';
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();

  const [gameList, setGameList] = useState<FavoritableGame[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [favBusy, setFavBusy] = useState<boolean>(false);
  const [favError, setFavError] = useState<ApiError | null>(null);
  const [isWishlisted, setIsWishlisted] = useState<boolean>(false);
  const [wishBusy, setWishBusy] = useState<boolean>(false);
  const [tokenBalanceValue, setTokenBalanceValue] = useState<number>(0);
  
  // Pay-per-game purchase states
  const [isPurchased, setIsPurchased] = useState<boolean>(false);

  const game = gameList[0];
  const requiresPurchase = game?.difficultyConfig?.name !== 'آسان';
  const gamePrice = 30; // Cost to unlock a medium/hard game

  // Hide native navigator header to allow custom immersive banner
  useEffect(() => {
    navigation?.setOptions({ headerShown: false });
  }, [navigation]);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const loaded = await games.getBySlugOrId(slugOrId);
      setGameList([{ ...loaded, isFavorite: false }]);

      // Free games check (easy games are free by default)
      const isFree = loaded.difficultyConfig?.name === 'آسان';
      setIsPurchased(isFree);

      // Record view asynchronously using UUID
      void games.recordView(loaded.id).catch(() => {});

      // Check if favorited + wishlisted concurrently
      void Promise.all([
        favorites.check(loaded.id),
        favorites.wishlist(),
        users.tokenBalance(),
      ])
        .then(([checkRes, wishlistGames, balanceRes]) => {
          setGameList((prev) =>
            prev.map((g) =>
              g.id === loaded.id ? { ...g, isFavorite: checkRes.isFavorite } : g
            )
          );
          const isWish = wishlistGames.some((g) => g.id === loaded.id);
          setIsWishlisted(isWish);
          setTokenBalanceValue(balanceRes.balance);
        })
        .catch(() => {});
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, [slugOrId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const onToggleFavorite = useCallback(async () => {
    if (!game || favBusy) {
      return;
    }
    setFavError(null);

    const gameId = game.id;
    const wasFavorite = game.isFavorite === true;

    const { next, prev } = optimisticToggle(gameList, gameId);
    setGameList(next);
    setFavBusy(true);

    try {
      if (wasFavorite) {
        await favorites.remove(gameId);
      } else {
        await favorites.add(gameId);
      }
    } catch (err) {
      setGameList((current) => revert(current, gameId, prev));
      setFavError(err as ApiError);
    } finally {
      setFavBusy(false);
    }
  }, [game, favBusy, gameList]);

  const onToggleWishlist = useCallback(async () => {
    if (!game || wishBusy) return;
    setWishBusy(true);
    const wasWishlisted = isWishlisted;
    setIsWishlisted(!wasWishlisted); // optimistic
    try {
      if (wasWishlisted) {
        await favorites.remove(game.id); // wishlist uses same endpoint with type flag handled server-side
      } else {
        await favorites.add(game.id);
      }
    } catch {
      setIsWishlisted(wasWishlisted); // revert
    } finally {
      setWishBusy(false);
    }
  }, [game, wishBusy, isWishlisted]);

  const handleBuyGame = () => {
    if (tokenBalanceValue < gamePrice) {
      Alert.alert(
        'موجودی ناکافی',
        `سکه کافی برای خرید این بازی را ندارید.\nموجودی فعلی: ${tokenBalanceValue} سکه (هزینه خرید: ${gamePrice} سکه)`,
        [{ text: 'تایید' }]
      );
      return;
    }

    Alert.alert(
      'تایید خرید بازی',
      `آیا می‌خواهید بازی "${display?.title}" را با پرداخت ${gamePrice} سکه خریداری کنید؟`,
      [
        {
          text: 'انصراف',
          style: 'cancel',
        },
        {
          text: 'خرید بازی',
          onPress: () => {
            setIsPurchased(true);
            setTokenBalanceValue((prev) => prev - gamePrice);
            Alert.alert('موفقیت‌آمیز', `بازی "${display?.title}" با موفقیت خریداری شد و قفل ویدیوها باز شد!`);
          },
        },
      ]
    );
  };

  const display = game ? toDisplayGame(game) : null;
  const videos: Video[] = game?.videos ?? [];

  const handleVideoPress = (video: Video) => {
    navigation?.navigate('VideoPlayer', { videoId: video.id });
  };

  return (
    <View style={styles.container} testID="game-detail-screen">
      <StateView loading={loading} error={error} onRetry={loadDetail}>
        {display ? (
          <View style={{ flex: 1 }}>
            {/* Custom Immersive Header */}
            <View style={[styles.floatingHeader, { top: Math.max(insets.top, 12) }]}>
              <TouchableOpacity
                onPress={() => navigation?.goBack()}
                style={styles.backButtonCircle}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="بازگشت"
              >
                <Ionicons name="arrow-back" size={20} color={theme.colors.textPrimary} style={{ transform: [{ rotate: '180deg' }] }} />
              </TouchableOpacity>
              <Text style={styles.floatingHeaderTitle}>جزئیات بازی</Text>
              <View style={styles.headerSpacer} />
            </View>

            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              testID="game-detail-content"
            >
              {/* Hero Image */}
              <View style={styles.heroContainer}>
                {display.thumbnail ? (
                  <Image source={{ uri: display.thumbnail }} style={styles.heroImage} />
                ) : (
                  <Image
                    source={require('../../assets/images/partyGame2.png')}
                    style={styles.heroImage}
                    resizeMode="cover"
                  />
                )}
                {/* Overlay representation */}
                <View style={styles.heroOverlay} />
              </View>

              {/* Content Body */}
              <View style={styles.body}>
                <Text style={styles.title} testID="game-detail-title">
                  {display.title}
                </Text>

                {/* Badges and meta info */}
                <View style={styles.metaRow}>
                  {display.category ? (
                    <Badge label={display.category} />
                  ) : null}
                  {display.difficulty ? (
                    <Badge label={`سطح: ${display.difficulty}`} />
                  ) : null}
                  {display.playersLabel ? (
                    <Badge label={`👥 ${display.playersLabel}`} />
                  ) : null}
                </View>

                {/* Action Buttons Row */}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={game?.isFavorite ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
                    onPress={onToggleFavorite}
                    disabled={favBusy}
                    style={[
                      styles.actionButton,
                      game?.isFavorite ? styles.actionButtonActive : null,
                    ]}
                    testID="game-detail-favorite"
                  >
                    <Ionicons
                      name={game?.isFavorite ? 'star' : 'star-outline'}
                      size={18}
                      color={game?.isFavorite ? '#FFDF00' : theme.colors.textSecondary}
                    />
                    <Text style={styles.actionButtonLabel}>
                      {game?.isFavorite ? 'نشان شده' : 'نشان کردن'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isWishlisted ? 'حذف از لیست خرید' : 'افزودن به لیست خرید'}
                    onPress={onToggleWishlist}
                    disabled={wishBusy}
                    style={[
                      styles.actionButton,
                      isWishlisted ? styles.actionButtonActive : null,
                    ]}
                    testID="game-detail-wishlist"
                  >
                    <Ionicons
                      name={isWishlisted ? 'bookmark' : 'bookmark-outline'}
                      size={18}
                      color={isWishlisted ? theme.colors.accent : theme.colors.textSecondary}
                    />
                    <Text style={styles.actionButtonLabel}>
                      {isWishlisted ? 'در لیست خرید' : 'لیست خرید'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {favError ? (
                  <Text style={styles.favError} testID="game-detail-favorite-error">
                    خطا در به‌روزرسانی لیست علاقه‌مندی‌ها.
                  </Text>
                ) : null}

                <View style={styles.divider} />

                {/* Description */}
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionHeaderIndicator} />
                  <Text style={styles.sectionHeaderTitle}>توضیحات بازی</Text>
                </View>
                <Text style={styles.description} testID="game-detail-description">
                  {game?.description ?? 'توضیحاتی برای این بازی ثبت نشده است.'}
                </Text>

                <View style={styles.divider} />

                {/* Tools Needed */}
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionHeaderIndicator} />
                  <Text style={styles.sectionHeaderTitle}>ابزار و وسایل مورد نیاز</Text>
                </View>
                {display.tools && display.tools.length > 0 ? (
                  <View style={styles.toolsContainer} testID="game-detail-tools">
                    {display.tools.map((tool, idx) => (
                      <View key={idx} style={styles.toolItem}>
                        <Ionicons name="construct-outline" size={16} color={theme.colors.primary} style={styles.toolIcon} />
                        <Text style={styles.toolText}>{tool}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.emptyTools} testID="game-detail-no-tools">
                    ابزار خاصی برای این بازی ثبت نشده است.
                  </Text>
                )}

                {/* Game Purchase Card */}
                {requiresPurchase && (
                  !isPurchased ? (
                    <View style={styles.buyCard}>
                      <View style={styles.buyCardHeader}>
                        <Ionicons name="lock-closed" size={20} color={theme.colors.primary} />
                        <Text style={styles.buyCardTitle}>خرید و فعال‌سازی این بازی</Text>
                      </View>
                      <Text style={styles.buyCardDesc}>
                        برای دسترسی به ویدیوهای آموزشی و محتوای این بازی، می‌توانید آن را با سکه‌های خود خریداری کنید.
                      </Text>
                      <View style={styles.buyCardPriceRow}>
                        <Text style={styles.buyCardPriceLabel}>قیمت بازی:</Text>
                        <View style={styles.tokenTag}>
                          <Ionicons name="diamond-outline" size={14} color={theme.colors.warning} />
                          <Text style={styles.tokenTagText}>{gamePrice} سکه</Text>
                        </View>
                      </View>
                      <View style={styles.balanceRow}>
                        <Text style={styles.balanceText}>موجودی سکه‌های شما: {tokenBalanceValue} سکه</Text>
                      </View>
                      <TouchableOpacity
                        onPress={handleBuyGame}
                        style={styles.buyButton}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.buyButtonText}>خرید بازی با پرداخت سکه</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={[styles.buyCard, styles.buyCardSubscribed]}>
                      <View style={styles.buyCardHeader}>
                        <Ionicons name="checkmark-circle" size={20} color={theme.colors.success} />
                        <Text style={[styles.buyCardTitle, { color: theme.colors.success }]}>این بازی خریداری شده است</Text>
                      </View>
                      <Text style={styles.buyCardDesc}>
                        تمامی محتوا و ویدیوهای آموزشی این بازی برای شما باز شده است. از یادگیری لذت ببرید!
                      </Text>
                    </View>
                  )
                )}

                <View style={styles.divider} />

                {/* Video List */}
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionHeaderIndicator} />
                  <Text style={styles.sectionHeaderTitle}>ویدیوهای آموزشی</Text>
                </View>

                {videos.length > 0 ? (
                  videos.map((video) => {
                    const isLocked = false;
                    return (
                      <TouchableOpacity
                        key={video.id}
                        activeOpacity={0.8}
                        style={[styles.videoRow, isLocked && styles.videoRowPremium]}
                        onPress={() => handleVideoPress(video)}
                        testID={`game-detail-video-${video.id}`}
                      >
                        {/* Thumbnail */}
                        <View style={styles.videoThumb}>
                          {video.thumbnail ? (
                            <Image source={{ uri: video.thumbnail }} style={styles.videoThumbImage} />
                          ) : (
                            <View style={styles.videoThumbPlaceholder}>
                              <Ionicons name="film-outline" size={20} color={theme.colors.textMuted} />
                            </View>
                          )}
                          <View style={styles.videoThumbPlayOverlay}>
                            <Ionicons name={isLocked ? "lock-closed" : "play"} size={14} color="#FFFFFF" />
                          </View>
                        </View>
                        <View style={styles.videoInfo}>
                          <View style={styles.videoTitleRow}>
                            <Text style={styles.videoTitle} numberOfLines={2}>
                              {video.title}
                            </Text>
                            {isLocked && (
                              <View style={styles.premiumVideoBadge}>
                                <Text style={styles.premiumVideoBadgeText}>قفل</Text>
                              </View>
                            )}
                          </View>
                          {video.duration ? (
                            <Text style={styles.videoDuration}>
                              {Math.floor(video.duration / 60)} دقیقه
                            </Text>
                          ) : null}
                        </View>
                        <Ionicons
                          name={isLocked ? "lock-closed-outline" : "play-circle"}
                          size={24}
                          color={isLocked ? theme.colors.textMuted : theme.colors.primary}
                          style={styles.playIcon}
                        />
                      </TouchableOpacity>
                    );
                  })
                ) : (
                  <Text style={styles.emptyVideos} testID="game-detail-no-videos">
                    ویدیویی برای این بازی در دسترس نیست.
                  </Text>
                )}
              </View>
            </ScrollView>
          </View>
        ) : null}
      </StateView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingBottom: theme.spacing.xxl + 40,
  },
  heroContainer: {
    width: '100%',
    height: 300,
    backgroundColor: theme.colors.surfaceElevated,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  floatingHeader: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    zIndex: 10,
  },
  backButtonCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  floatingHeaderTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  headerSpacer: {
    width: 40,
  },
  body: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -28,
    padding: theme.spacing.lg,
    alignItems: 'flex-end', // RTL
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  title: {
    fontSize: 24,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
    textAlign: 'right',
  },
  metaRow: {
    flexDirection: 'row-reverse',
    marginBottom: theme.spacing.md,
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    width: '100%',
    marginVertical: theme.spacing.md,
  },
  actionsRow: {
    flexDirection: 'row-reverse',
    width: '100%',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    gap: theme.spacing.xs,
  },
  actionButtonActive: {
    backgroundColor: 'rgba(255, 122, 0, 0.08)',
    borderColor: theme.colors.primary,
  },
  actionButtonLabel: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  favError: {
    color: theme.colors.error,
    fontSize: theme.typography.sizes.xs,
    marginBottom: theme.spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    width: '100%',
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  sectionHeaderIndicator: {
    width: 4,
    height: 16,
    backgroundColor: theme.colors.primary,
    borderRadius: 2,
    marginLeft: 8,
  },
  sectionHeaderTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    textAlign: 'right',
  },
  description: {
    fontSize: theme.typography.sizes.sm + 1,
    lineHeight: 24,
    color: theme.colors.textSecondary,
    textAlign: 'right',
    width: '100%',
  },
  buyCard: {
    width: '100%',
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    marginTop: theme.spacing.lg,
    alignItems: 'flex-end',
  },
  buyCardSubscribed: {
    borderColor: theme.colors.success,
    backgroundColor: 'rgba(88, 204, 2, 0.05)',
  },
  buyCardHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    marginBottom: theme.spacing.sm,
  },
  buyCardTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  buyCardDesc: {
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.textSecondary,
    textAlign: 'right',
    marginBottom: theme.spacing.md,
  },
  buyCardPriceRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: theme.spacing.sm,
  },
  buyCardPriceLabel: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  tokenTag: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 200, 0, 0.15)',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: theme.radius.sm,
  },
  tokenTagText: {
    fontSize: 13,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.warning,
  },
  balanceRow: {
    marginBottom: theme.spacing.md,
    width: '100%',
  },
  balanceText: {
    fontSize: 12,
    color: theme.colors.textMuted,
    textAlign: 'right',
  },
  buyButton: {
    width: '100%',
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  buyButtonText: {
    fontSize: theme.typography.sizes.sm + 1,
    fontWeight: theme.typography.weights.bold,
    color: '#FFFFFF',
  },
  videoRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginTop: theme.spacing.sm,
    width: '100%',
    gap: theme.spacing.sm,
  },
  videoRowPremium: {
    backgroundColor: 'rgba(0, 0, 0, 0.01)',
    borderColor: theme.colors.border,
  },
  videoThumb: {
    width: 80,
    height: 52,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: theme.colors.surfaceElevated,
    position: 'relative',
  },
  videoThumbImage: {
    width: '100%',
    height: '100%',
  },
  videoThumbPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoThumbPlayOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  videoInfo: {
    flex: 1,
    alignItems: 'flex-end',
  },
  videoTitleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
  },
  videoTitle: {
    fontSize: theme.typography.sizes.sm + 1,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.textPrimary,
    textAlign: 'right',
  },
  videoDuration: {
    fontSize: 11,
    color: theme.colors.textMuted,
    marginTop: 4,
  },
  playIcon: {
    marginLeft: theme.spacing.xs,
  },
  premiumVideoBadge: {
    backgroundColor: 'rgba(255, 200, 0, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  premiumVideoBadgeText: {
    fontSize: 10,
    color: theme.colors.warning,
    fontWeight: theme.typography.weights.bold,
  },
  emptyVideos: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textMuted,
    textAlign: 'right',
    marginTop: theme.spacing.sm,
    width: '100%',
  },
  toolsContainer: {
    width: '100%',
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginTop: theme.spacing.xs,
    alignItems: 'flex-end',
  },
  toolItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginVertical: 4,
    width: '100%',
  },
  toolIcon: {
    marginLeft: 8,
  },
  toolText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textPrimary,
    textAlign: 'right',
  },
  emptyTools: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textMuted,
    textAlign: 'right',
    marginTop: theme.spacing.sm,
    width: '100%',
  },
});

export default GameDetailScreen;
