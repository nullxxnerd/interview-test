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
import { StateView } from '@/components/StateView';
import theme from '@/theme/theme';

const GRID_COLUMNS = 2;
const GRID_GAP = theme.spacing.sm;
const SCREEN_WIDTH = Dimensions.get('window').width;
const ITEM_SIZE = (SCREEN_WIDTH - GRID_GAP * (GRID_COLUMNS + 1)) / GRID_COLUMNS;

export type FavoritesScreenProps = {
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

/** Single grid cell */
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
      testID={`favorites-cell-${game.id}`}
    >
      <View style={styles.imageWrapper}>
        {game.thumbnail ? (
          <Image
            source={{ uri: game.thumbnail }}
            style={styles.cellImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.cellPlaceholder}>
            <Ionicons name="game-controller" size={32} color={theme.colors.textMuted} />
          </View>
        )}
        {/* Bottom overlay gradient */}
        <View style={styles.cellOverlay}>
          <Text style={styles.cellTitle} numberOfLines={2}>
            {game.title}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function FavoritesScreen({
  navigation,
}: FavoritesScreenProps): React.ReactElement {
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
      const result = await favoritesApi.list();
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
        <FlatList
          data={Array.from({ length: 9 }, (_, i) => i)}
          keyExtractor={(item) => String(item)}
          numColumns={GRID_COLUMNS}
          renderItem={() => <GridSkeleton />}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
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
        emptyMessage="شما هنوز بازی نشان‌شده‌ای ندارید."
        onRetry={load}
      >
        <FlatList
          testID="favorites-list"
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
  },
  imageWrapper: {
    width: '100%',
    aspectRatio: 4 / 3,
    backgroundColor: theme.colors.surfaceElevated,
    position: 'relative',
  },
  cellImage: {
    width: '100%',
    height: '100%',
  },
  cellPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceElevated,
  },
  cellOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  cellTitle: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.semibold,
    color: '#FFFFFF',
    textAlign: 'right',
    lineHeight: 16,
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

export default FavoritesScreen;
