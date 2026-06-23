import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import * as favorites from '../../api/favorites.api';
import * as games from '../../api/games.api';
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

export type GameDetailScreenParams = { slugOrId: string };

type LooseRoute = { params?: { slugOrId?: string } };

export type GameDetailScreenProps = {
  route?: LooseRoute;
  navigation?: any;
};

export function GameDetailScreen({ route, navigation }: GameDetailScreenProps): React.ReactElement {
  const slugOrId = route?.params?.slugOrId ?? '';

  const [gameList, setGameList] = useState<FavoritableGame[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [favBusy, setFavBusy] = useState<boolean>(false);
  const [favError, setFavError] = useState<ApiError | null>(null);
  const [isWishlisted, setIsWishlisted] = useState<boolean>(false);
  const [wishBusy, setWishBusy] = useState<boolean>(false);

  const game = gameList[0];

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const loaded = await games.getBySlugOrId(slugOrId);
      setGameList([{ ...loaded, isFavorite: false }]);

      // Record view asynchronously using UUID
      void games.recordView(loaded.id).catch(() => {});

      // Check if favorited + wishlisted concurrently
      void Promise.all([
        favorites.check(loaded.id),
        favorites.wishlist(),
      ])
        .then(([checkRes, wishlistGames]) => {
          setGameList((prev) =>
            prev.map((g) =>
              g.id === loaded.id ? { ...g, isFavorite: checkRes.isFavorite } : g
            )
          );
          const isWish = wishlistGames.some((g) => g.id === loaded.id);
          setIsWishlisted(isWish);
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
      // Revert optimistic update using fixed revert helper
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

  const display = game ? toDisplayGame(game) : null;
  const videos: Video[] = game?.videos ?? [];

  const handleVideoPress = (videoId: string) => {
    navigation?.navigate('VideoPlayer', { videoId });
  };

  return (
    <View style={styles.container} testID="game-detail-screen">
      <StateView loading={loading} error={error} onRetry={loadDetail}>
        {display ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            testID="game-detail-content"
          >
            {/* Hero Image */}
            <View style={styles.heroContainer}>
              {display.thumbnail ? (
                <Image source={{ uri: display.thumbnail }} style={styles.heroImage} />
              ) : (
                <View style={[styles.heroImage, styles.imagePlaceholder]} />
              )}
              {/* Blur Overlay gradient representation */}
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
                  <Badge
                    label={display.category}
                    color={game.categoryConfig?.color as string}
                  />
                ) : null}
                {display.difficulty ? (
                  <Badge
                    label={`سطح: ${display.difficulty}`}
                    color={theme.colors.surfaceElevated}
                  />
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
                    game?.isFavorite ? styles.actionButtonFav : null,
                  ]}
                  testID="game-detail-favorite"
                >
                  <Ionicons
                    name={game?.isFavorite ? 'star' : 'star-outline'}
                    size={18}
                    color={game?.isFavorite ? '#FFDF00' : theme.colors.textPrimary}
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
                    isWishlisted ? styles.actionButtonWish : null,
                  ]}
                  testID="game-detail-wishlist"
                >
                  <Ionicons
                    name={isWishlisted ? 'bookmark' : 'bookmark-outline'}
                    size={18}
                    color={isWishlisted ? theme.colors.accent : theme.colors.textPrimary}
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

              {/* Description */}
              <Text style={styles.sectionHeading}>توضیحات بازی</Text>
              <Text style={styles.description} testID="game-detail-description">
                {game?.description ?? 'توضیحاتی برای این بازی ثبت نشده است.'}
              </Text>

              {/* Video List */}
              <View style={styles.sectionHeadingRow}>
                <Text style={styles.sectionHeading}>ویدیوهای آموزشی</Text>
                {videos.length > 0 && (
                  <View style={styles.videoCountChip}>
                    <Text style={styles.videoCountText}>{videos.length} ویدیو</Text>
                  </View>
                )}
              </View>
              {videos.length > 0 ? (
                videos.map((video) => (
                  <TouchableOpacity
                    key={video.id}
                    activeOpacity={0.8}
                    style={styles.videoRow}
                    onPress={() => handleVideoPress(video.id)}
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
                        <Ionicons name="play" size={12} color="#FFFFFF" />
                      </View>
                    </View>
                    <View style={styles.videoInfo}>
                      <Text style={styles.videoTitle} numberOfLines={2}>
                        {video.title}
                      </Text>
                      {video.duration ? (
                        <Text style={styles.videoDuration}>
                          {Math.floor(video.duration / 60)} دقیقه
                        </Text>
                      ) : null}
                    </View>
                    <Ionicons
                      name="play-circle"
                      size={22}
                      color={theme.colors.primary}
                      style={styles.playIcon}
                    />
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.emptyVideos} testID="game-detail-no-videos">
                  ویدیویی برای این بازی در دسترس نیست.
                </Text>
              )}
            </View>
          </ScrollView>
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
    paddingBottom: theme.spacing.xxl,
  },
  heroContainer: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: theme.colors.surfaceElevated,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    backgroundColor: theme.colors.surfaceElevated,
  },
  heroOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  body: {
    padding: theme.spacing.lg,
    alignItems: 'flex-end', // RTL alignment
  },
  title: {
    fontSize: theme.typography.sizes.xxl,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
    textAlign: 'right',
  },
  metaRow: {
    flexDirection: 'row-reverse', // Badges flow RTL
    marginBottom: theme.spacing.lg,
    flexWrap: 'wrap',
  },
  actionsRow: {
    flexDirection: 'row-reverse',
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  actionButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: theme.spacing.xs,
  },
  actionButtonFav: {
    backgroundColor: 'rgba(255, 122, 0, 0.1)',
    borderColor: theme.colors.primary,
  },
  actionButtonWish: {
    backgroundColor: 'rgba(28, 176, 246, 0.1)',
    borderColor: theme.colors.accent,
  },
  actionButtonLabel: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.textPrimary,
  },
  favError: {
    color: theme.colors.error,
    fontSize: theme.typography.sizes.xs,
    marginBottom: theme.spacing.md,
  },
  sectionHeadingRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: theme.spacing.xl,
    marginBottom: theme.spacing.sm,
  },
  sectionHeading: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.primary,
    textAlign: 'right',
  },
  videoCountChip: {
    backgroundColor: theme.colors.surfaceElevated,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.radius.round,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  videoCountText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textMuted,
    fontWeight: theme.typography.weights.medium,
  },
  description: {
    fontSize: theme.typography.sizes.md,
    lineHeight: 24,
    color: theme.colors.textSecondary,
    textAlign: 'right',
  },
  videoRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    width: '100%',
    gap: theme.spacing.sm,
  },
  videoThumb: {
    width: 72,
    height: 48,
    borderRadius: theme.radius.sm,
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
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  playIcon: {
    marginLeft: theme.spacing.xs,
  },
  videoInfo: {
    flex: 1,
    alignItems: 'flex-end', // Text aligned to the right
  },
  videoTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textPrimary,
    textAlign: 'right',
  },
  videoDuration: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  emptyVideos: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textMuted,
    textAlign: 'right',
    marginTop: theme.spacing.sm,
  },
});

export default GameDetailScreen;
