import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type ViewStyle } from 'react-native';
import theme from '../theme/theme';

export type SkeletonLoaderProps = {
  style?: ViewStyle;
};

export function SkeletonLoader({ style }: SkeletonLoaderProps): React.ReactElement {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const pulse = Animated.loop(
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: '#2A2A35',
    borderRadius: theme.radius.sm,
  },
  cardContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    marginBottom: theme.spacing.lg,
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
  },
  cardTitle: {
    width: '60%',
    height: 18,
    marginBottom: theme.spacing.sm,
  },
  cardCategory: {
    width: '30%',
    height: 12,
  },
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
  rowContainer: {
    flexDirection: 'row-reverse', // Persian RTL row
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  rowThumbnail: {
    width: 80,
    aspectRatio: 16 / 9,
    borderRadius: theme.radius.sm,
    marginLeft: theme.spacing.md,
  },
  rowBody: {
    flex: 1,
    alignItems: 'flex-end', // RTL content alignment
  },
  rowTitle: {
    width: '80%',
    height: 16,
    marginBottom: theme.spacing.sm,
  },
  rowSub: {
    width: '45%',
    height: 12,
  },
});

export default SkeletonLoader;
