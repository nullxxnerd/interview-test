import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { ApiError, WatchHistoryItem } from '@/api/types';
import { StateView } from '@/components/StateView';
import { watchHistoryApi } from '@/api/watchHistory.api';
import { HistoryRowSkeleton } from '@/components/SkeletonLoader';
import theme from '@/theme/theme';

export type WatchHistoryScreenProps = {
  navigation: any;
};

function itemTitle(item: WatchHistoryItem): string {
  const title = item.video?.title;
  if (typeof title === 'string' && title.trim().length > 0) {
    return title;
  }
  return 'ویدیوی بدون عنوان';
}

export function WatchHistoryScreen({
  navigation,
}: WatchHistoryScreenProps): React.ReactElement {
  const [items, setItems] = useState<WatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await watchHistoryApi.list();
      setItems(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePress = useCallback(
    (item: WatchHistoryItem) => {
      navigation?.navigate?.('VideoPlayer', { videoId: item.videoId });
    },
    [navigation]
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <FlatList
          data={[1, 2, 3, 4]}
          keyExtractor={(item) => String(item)}
          renderItem={() => <HistoryRowSkeleton />}
          contentContainerStyle={styles.listContent}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StateView
        loading={false}
        error={error}
        isEmpty={items.length === 0}
        emptyMessage="شما هنوز هیچ ویدیویی تماشا نکرده‌اید."
        onRetry={load}
      >
        <FlatList
          testID="watch-history-list"
          data={items}
          keyExtractor={(item) => item.videoId}
          renderItem={({ item }) => {
            const duration = item.video?.duration || 1;
            const pct = Math.max(0, Math.min(100, Math.round((item.progress / duration) * 100)));

            return (
              <TouchableOpacity
                style={styles.row}
                activeOpacity={0.8}
                onPress={() => handlePress(item)}
                accessibilityRole="button"
                accessibilityLabel={itemTitle(item)}
                testID={`watch-history-item-${item.videoId}`}
              >
                {/* Visual Video Thumbnail representation */}
                {item.video?.thumbnail ? (
                  <Image source={{ uri: item.video.thumbnail }} style={styles.thumbnail} />
                ) : (
                  <View style={styles.thumbnailPlaceholder}>
                    <Ionicons name="play" size={20} color={theme.colors.textSecondary} />
                  </View>
                )}

                <View style={styles.rowBody}>
                  <Text style={styles.title} numberOfLines={2}>
                    {itemTitle(item)}
                  </Text>
                  
                  {/* Progress Info */}
                  <View style={styles.progressContainer}>
                    <View style={styles.progressBarBg}>
                      <View style={[styles.progressBarFill, { width: `${pct}%` }]} />
                    </View>
                    <Text style={styles.progressText}>%{pct} تماشا شده</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={styles.listContent}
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
  row: {
    flexDirection: 'row-reverse', // RTL flow
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  thumbnail: {
    width: 80,
    aspectRatio: 16 / 9,
    borderRadius: theme.radius.sm,
    marginLeft: theme.spacing.md,
    backgroundColor: theme.colors.surfaceElevated,
  },
  thumbnailPlaceholder: {
    width: 80,
    aspectRatio: 16 / 9,
    borderRadius: theme.radius.sm,
    marginLeft: theme.spacing.md,
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    alignItems: 'flex-end', // RTL align
  },
  title: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.textPrimary,
    textAlign: 'right',
    marginBottom: theme.spacing.xs,
  },
  progressContainer: {
    width: '100%',
    alignItems: 'flex-end',
    marginTop: theme.spacing.xs,
  },
  progressBarBg: {
    width: '80%',
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: theme.radius.round,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  progressText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.medium,
  },
});

export default WatchHistoryScreen;
