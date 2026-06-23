import React, { useCallback, useEffect, useState } from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { favoritesApi } from '@/api/favorites.api';
import type { ApiError, Game } from '@/api/types';
import ScreenHeader from '@/components/ScreenHeader';
import { StateView } from '@/components/StateView';
import theme from '@/theme/theme';

const GRID_COLUMNS = 2;
const GRID_GAP = theme.spacing.sm;
const SCREEN_WIDTH = Dimensions.get('window').width;
const ITEM_SIZE = (SCREEN_WIDTH - GRID_GAP * (GRID_COLUMNS + 1)) / GRID_COLUMNS;

export type WishlistScreenProps = {
  navigation: any;
};

/** Pulsing skeleton cell for the grid loading state */
function GridSkeleton(): React.ReactElement {
  const pulseAnim = React.useRef(new Animated.Value(0.3)).current;

  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <Animated.View style={[styles.skeletonCell, { opacity: pulseAnim }]} />
  );
}

/** Single grid cell with enhanced wishlist details */
function GridCell({
  game,
  onPress,
}: {
  game: Game;
  onPress: (game: Game) => void;
}): React.ReactElement {
  return (
    <TouchableOpacity
      style={styles.gridCell}
      activeOpacity={0.85}
      onPress={() => onPress(game)}
      accessibilityRole="button"
      accessibilityLabel={game.title}
      testID={`wishlist-cell-${game.id}`}
    >
      {game.thumbnail ? (
        <Image
          source={{ uri: game.thumbnail }}
          style={styles.cellImage}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.cellPlaceholder}>
          <Ionicons name="game-controller" size={28} color={theme.colors.textMuted} />
        </View>
      )}

      {/* Bookmark indicator with pulsing effect */}
      <View style={styles.bookmarkBadge}>
        <Ionicons name="bookmark" size={16} color={theme.colors.accent} />
      </View>

      {/* Enhanced overlay with more details */}
      <View style={styles.cellOverlay}>
        <Text style={styles.cellTitle} numberOfLines={2}>
          {game.title}
        </Text>
        
        {/* Detailed info row */}
        <View style={styles.detailsRow}>
          {game.price != null && (
            <View style={styles.priceContainer}>
              <Ionicons name="pricetag" size={10} color="#FFD700" />
              <Text style={styles.priceText}>
                {game.price === 0 ? 'رایگان' : `${game.price} سکه`}
              </Text>
            </View>
          )}
          {game.category && (
            <View style={styles.categoryChip}>
              <Text style={styles.categoryChipText} numberOfLines={1}>
                {game.category}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function WishlistScreen({
  navigation,
}: WishlistScreenProps): React.ReactElement {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const result = await favoritesApi.wishlist();
      setGames(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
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
        <ScreenHeader title="لیست خرید" onBack={() => navigation?.goBack?.()} />
        <FlatList
          data={Array.from({ length: 9 }, (_, i) => i)}
          keyExtractor={(item) => String(item)}
          numColumns={GRID_COLUMNS}
          renderItem={() => <GridSkeleton />}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={[styles.gridContent, { paddingTop: theme.spacing.sm }]}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title="لیست خرید" onBack={() => navigation?.goBack?.()} />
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
          numColumns={GRID_COLUMNS}
          renderItem={({ item }) => (
            <GridCell game={item} onPress={handlePress} />
          )}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={theme.colors.primary}
            />
          }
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
  
  gridContent: {
    padding: GRID_GAP,
    paddingTop: theme.spacing.md,
  },
  gridRow: {
    justifyContent: 'space-between',
    gap: GRID_GAP,
  },

  /* ── Grid Cell ── */
  gridCell: {
    width: ITEM_SIZE,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surfaceElevated,
    overflow: 'hidden',
    marginBottom: GRID_GAP,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderBottomWidth: 3,
    borderBottomColor: theme.colors.border,
  },
  cellImage: {
    width: '100%',
    aspectRatio: 4 / 3,
  },
  cellPlaceholder: {
    width: '100%',
    aspectRatio: 4 / 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceElevated,
  },
  bookmarkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 14,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  cellOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    left: 0,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.75)',
  },
  cellTitle: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
    color: '#FFFFFF',
    textAlign: 'right',
    lineHeight: 16,
    marginBottom: 4,
    writingDirection: 'rtl',
  },
  detailsRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  priceContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.radius.sm,
  },
  priceText: {
    fontSize: 9,
    color: '#FFD700',
    fontWeight: theme.typography.weights.bold,
    writingDirection: 'rtl',
  },
  categoryChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.radius.sm,
    maxWidth: 70,
  },
  categoryChipText: {
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: theme.typography.weights.medium,
    textAlign: 'right',
    writingDirection: 'rtl',
  },

  /* ── Skeleton ── */
  skeletonCell: {
    width: ITEM_SIZE,
    aspectRatio: 4 / 3,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surfaceElevated,
    marginBottom: GRID_GAP,
  },
});

export default WishlistScreen;
