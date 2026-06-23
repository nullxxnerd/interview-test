import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import type { Game } from '../api/types';
import { toDisplayGame } from '../utils/gameDisplay';
import { Badge } from './Badge';
import theme from '../theme/theme';

export type GameCardProps = {
  game: Game;
  onPress?: (game: Game) => void;
  /** When true, renders a compact half-width card for 2-column grids */
  compact?: boolean;
};

export function GameCard({ game, onPress, compact = false }: GameCardProps): React.ReactElement {
  const display = toDisplayGame(game);

  return (
    <TouchableOpacity
      style={[styles.card, compact && styles.cardCompact]}
      activeOpacity={0.85}
      onPress={onPress ? () => onPress(game) : undefined}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={display.title}
      testID={`game-card-${display.id}`}
    >
      <View style={[styles.thumbnailWrapper, compact && styles.thumbnailWrapperCompact]}>
        {display.thumbnail ? (
          <Image
            source={{ uri: display.thumbnail }}
            style={styles.thumbnail}
            resizeMode="cover"
            testID={`game-card-thumbnail-${display.id}`}
          />
        ) : (
          <View
            style={[styles.thumbnail, styles.thumbnailPlaceholder]}
            testID={`game-card-thumbnail-placeholder-${display.id}`}
          >
            <Text style={styles.placeholderIcon}>🎮</Text>
          </View>
        )}

        {/* Floating Category Badge */}
        {display.category ? (
          <View style={styles.floatingBadge}>
            <Badge
              label={display.category}
              color={game.categoryConfig?.color as string || theme.colors.secondary}
            />
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={[styles.title, compact && styles.titleCompact]} numberOfLines={2}>
          {display.title}
        </Text>

        {display.difficulty && !compact ? (
          <Text style={styles.difficulty} numberOfLines={1}>
            سطح: {display.difficulty}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardCompact: {
    flex: 1,
    marginHorizontal: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  thumbnailWrapper: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: theme.colors.surfaceElevated,
  },
  thumbnailWrapperCompact: {
    aspectRatio: 3 / 2,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbnailPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    fontSize: 32,
  },
  floatingBadge: {
    position: 'absolute',
    bottom: theme.spacing.sm,
    right: theme.spacing.sm, // RTL floating
  },
  body: {
    padding: theme.spacing.md,
    alignItems: 'flex-end', // RTL right align
  },
  title: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    lineHeight: 18,
    textAlign: 'right',
  },
  titleCompact: {
    fontSize: theme.typography.sizes.xs,
    lineHeight: 16,
  },
  difficulty: {
    marginTop: theme.spacing.xs,
    fontSize: 10,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.medium,
  },
});

export default GameCard;
