import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type ViewStyle } from 'react-native';
import theme from '../theme/theme';

export type SkeletonLoaderProps = {
  style?: ViewStyle;
};

export function SkeletonLoader({ style }: SkeletonLoaderProps): React.ReactElement {
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  return <Animated.View style={[styles.skeleton, style, { opacity: pulseAnim }]} />;
}

export function GameCardSkeleton(): React.ReactElement {
  return (
    <View style={styles.cardContainer}>
      <SkeletonLoader style={styles.cardThumbnail} />
      <View style={styles.cardBody}>
        <SkeletonLoader style={styles.cardTitle} />
        <SkeletonLoader style={styles.cardCategory} />
      </View>
    </View>
  );
}

/** Compact skeleton for 2-column grid layouts */
export function GridCardSkeleton(): React.ReactElement {
  return (
    <View style={styles.gridCardContainer}>
      <SkeletonLoader style={styles.gridThumbnail} />
      <View style={styles.cardBody}>
        <SkeletonLoader style={styles.gridTitle} />
        <SkeletonLoader style={styles.cardCategory} />
      </View>
    </View>
  );
}

export function RailCardSkeleton(): React.ReactElement {
  return (
    <View style={styles.railContainer}>
      <SkeletonLoader style={styles.railThumbnail} />
      <SkeletonLoader style={styles.railTitle} />
    </View>
  );
}

export function HistoryRowSkeleton(): React.ReactElement {
  return (
    <View style={styles.rowContainer}>
      <SkeletonLoader style={styles.rowThumbnail} />
      <View style={styles.rowBody}>
        <SkeletonLoader style={styles.rowTitle} />
        <SkeletonLoader style={styles.rowSub} />
        <SkeletonLoader style={styles.rowProgress} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.radius.sm,
  },
  /* ── Full-width card (Catalog list) ── */
  cardContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardThumbnail: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 0,
  },
  cardBody: {
    padding: theme.spacing.md,
    alignItems: 'flex-end',
    gap: theme.spacing.xs,
  },
  cardTitle: {
    width: '60%',
    height: 16,
  },
  cardCategory: {
    width: '30%',
    height: 10,
  },
  /* ── Compact grid card (2-col) ── */
  gridCardContainer: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    margin: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  gridThumbnail: {
    width: '100%',
    aspectRatio: 3 / 2,
    borderRadius: 0,
  },
  gridTitle: {
    width: '70%',
    height: 14,
  },
  /* ── Rail card (horizontal scroll) ── */
  railContainer: {
    width: 200,
    marginRight: theme.spacing.md,
  },
  railThumbnail: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: theme.radius.md,
  },
  railTitle: {
    width: '70%',
    height: 14,
    marginTop: theme.spacing.sm,
  },
  /* ── History row ── */
  rowContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  rowThumbnail: {
    width: 90,
    height: 56,
    borderRadius: theme.radius.md,
    marginLeft: theme.spacing.md,
  },
  rowBody: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 6,
  },
  rowTitle: {
    width: '80%',
    height: 14,
  },
  rowSub: {
    width: '45%',
    height: 10,
  },
  rowProgress: {
    width: '100%',
    height: 3,
    borderRadius: theme.radius.round,
  },
});

export default SkeletonLoader;
