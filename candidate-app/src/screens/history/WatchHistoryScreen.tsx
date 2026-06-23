import React, { useCallback, useEffect, useState } from 'react';
import {
  Animated,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { ApiError, WatchHistoryItem } from '@/api/types';
import { StateView } from '@/components/StateView';
import { watchHistoryApi } from '@/api/watchHistory.api';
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

/** Relative time in Persian */
function relativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return 'همین الان';
  if (diffMin < 60) return `${diffMin} دقیقه پیش`;
  if (diffHr < 24) return `${diffHr} ساعت پیش`;
  if (diffDay < 7) return `${diffDay} روز پیش`;
  if (diffDay < 30) return `${Math.floor(diffDay / 7)} هفته پیش`;
  return `${Math.floor(diffDay / 30)} ماه پیش`;
}

/** Pulsing skeleton row */
function SkeletonRow(): React.ReactElement {
  const pulseAnim = React.useRef(new Animated.Value(0.3)).current;

  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.6,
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
    <Animated.View style={[styles.skeletonRow, { opacity: pulseAnim }]}>
      <View style={styles.skeletonThumb} />
      <View style={styles.skeletonBody}>
        <View style={styles.skeletonLine} />
        <View style={[styles.skeletonLine, { width: '50%' }]} />
      </View>
    </Animated.View>
  );
}

/** Single history row — Instagram activity feed style */
function HistoryRow({
  item,
  onPress,
}: {
  item: WatchHistoryItem;
  onPress: () => void;
}): React.ReactElement {
  const duration = item.video?.duration || 1;
  const pct = Math.max(0, Math.min(100, Math.round((item.progress / duration) * 100)));
  const isComplete = pct >= 95;
  const isStarted = pct > 0 && !isComplete;

  return (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.6}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={itemTitle(item)}
      testID={`watch-history-item-${item.videoId}`}
    >
      {/* Thumbnail */}
      <View style={styles.thumbContainer}>
        {item.video?.thumbnail ? (
          <Image source={{ uri: item.video.thumbnail }} style={styles.thumbnail} />
        ) : (
          <View style={styles.thumbPlaceholder}>
            <Ionicons name="film-outline" size={22} color={theme.colors.textMuted} />
          </View>
        )}
        {/* Play overlay */}
        <View style={styles.playOverlay}>
          <View style={styles.playCircle}>
            <Ionicons name="play" size={14} color="#FFFFFF" />
          </View>
        </View>
        {/* Progress bar at bottom of thumbnail */}
        <View style={styles.thumbProgressBg}>
          <View
            style={[
              styles.thumbProgressFill,
              {
                width: `${pct}%` as any,
                backgroundColor: isComplete ? theme.colors.success : theme.colors.primary,
              },
            ]}
          />
        </View>
      </View>

      {/* Content body */}
      <View style={styles.rowBody}>
        <Text style={styles.title} numberOfLines={2}>
          {itemTitle(item)}
        </Text>

        {/* Status row */}
        <View style={styles.statusRow}>
          {isComplete ? (
            <View style={styles.completedBadge}>
              <Ionicons name="checkmark-circle" size={12} color={theme.colors.success} />
              <Text style={styles.completedText}>تماشا شد</Text>
            </View>
          ) : isStarted ? (
            <Text style={styles.resumeText}>ادامه تماشا • %{pct}</Text>
          ) : (
            <Text style={styles.pctText}>%{pct}</Text>
          )}
          <Text style={styles.timestamp}>
            {item.updatedAt ? relativeTime(item.updatedAt) : ''}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function WatchHistoryScreen({
  navigation,
}: WatchHistoryScreenProps): React.ReactElement {
  const [items, setItems] = useState<WatchHistoryItem[]>([]);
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
      const result = await watchHistoryApi.list();
      setItems(Array.isArray(result) ? result : []);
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
    (item: WatchHistoryItem) => {
      navigation?.navigate?.('VideoPlayer', { videoId: item.videoId });
    },
    [navigation]
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <FlatList
          data={[1, 2, 3, 4, 5]}
          keyExtractor={(item) => String(item)}
          renderItem={() => <SkeletonRow />}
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
          renderItem={({ item }) => (
            <HistoryRow item={item} onPress={() => handlePress(item)} />
          )}
          contentContainerStyle={styles.listContent}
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
  listContent: {
    paddingVertical: theme.spacing.sm,
  },

  /* ── History Row ── */
  row: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },

  /* ── Thumbnail ── */
  thumbContainer: {
    width: 100,
    height: 64,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    backgroundColor: theme.colors.surfaceElevated,
    marginLeft: theme.spacing.md,
    position: 'relative',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  playCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbProgressBg: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  thumbProgressFill: {
    height: '100%',
  },

  /* ── Row Body ── */
  rowBody: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
  },
  title: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.textPrimary,
    textAlign: 'right',
    lineHeight: 20,
  },
  statusRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  completedBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 3,
  },
  completedText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.success,
    fontWeight: theme.typography.weights.medium,
  },
  resumeText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.medium,
  },
  pctText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textMuted,
    fontWeight: theme.typography.weights.medium,
  },
  timestamp: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textMuted,
    fontWeight: theme.typography.weights.regular,
    textAlign: 'right',
  },

  /* ── Skeleton ── */
  skeletonRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  skeletonThumb: {
    width: 56,
    height: 56,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceElevated,
    marginLeft: theme.spacing.md,
  },
  skeletonBody: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 8,
  },
  skeletonLine: {
    width: '70%',
    height: 12,
    borderRadius: 6,
    backgroundColor: theme.colors.surfaceElevated,
  },
});

export default WatchHistoryScreen;
