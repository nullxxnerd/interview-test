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
};

export function GameCard({ game, onPress }: GameCardProps): React.ReactElement {
  const display = toDisplayGame(game);

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={onPress ? () => onPress(game) : undefined}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={display.title}
      testID={`game-card-${display.id}`}
    >
      <View style={styles.thumbnailWrapper}>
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
        <Text style={styles.title} numberOfLines={2}>
          {display.title}
        </Text>

        {display.difficulty ? (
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
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  thumbnailWrapper: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: theme.colors.surfaceElevated,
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
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    lineHeight: 22,
    textAlign: 'right',
  },
  difficulty: {
    marginTop: theme.spacing.xs,
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.medium,
  },
});

export default GameCard;
