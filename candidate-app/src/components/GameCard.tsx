import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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
  const categoryColor = game.categoryConfig?.color as string || theme.colors.secondary;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        compact && styles.cardCompact,
      ]}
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
          <Image
            source={require('../assets/images/partyGame2.png')}
            style={styles.thumbnail}
            resizeMode="cover"
            testID={`game-card-thumbnail-placeholder-${display.id}`}
          />
        )}

        {/* Floating Category Badge */}
        {display.category ? (
          <View style={styles.floatingBadge}>
            <Badge
              label={display.category}
              color={categoryColor}
            />
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={[styles.title, compact && styles.titleCompact]} numberOfLines={1}>
          {display.title}
        </Text>

        <View style={styles.cardMetaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="people-outline" size={12} color={theme.colors.textSecondary} />
            <Text style={styles.metaText}>{display.playersLabel}</Text>
          </View>
          {display.difficulty ? (
            <View style={styles.metaItem}>
              <Ionicons name="ribbon-outline" size={12} color={theme.colors.textSecondary} />
              <Text style={styles.metaText}>{display.difficulty}</Text>
            </View>
          ) : null}
        </View>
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
    borderWidth: 1.5,
    borderBottomWidth: 5,
    borderColor: theme.colors.border,
    borderBottomColor: '#D2D2D9',
  },
  cardCompact: {
    flex: 1,
    marginHorizontal: 6,
    marginBottom: theme.spacing.md,
  },
  thumbnailWrapper: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: theme.colors.surfaceElevated,
  },
  thumbnailWrapperCompact: {
    aspectRatio: 4 / 3,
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
    width: '100%',
  },
  titleCompact: {
    fontSize: 13,
    lineHeight: 18,
  },
  cardMetaRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  metaItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.medium,
  },
});

export default GameCard;
