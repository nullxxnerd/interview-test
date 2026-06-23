import React from 'react';
import {
  Image,
  ImageBackground,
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

export type TodayCardProps = {
  game: Game;
  onPress: (game: Game) => void;
  price?: string;
  isPreOrder?: boolean;
  testID?: string;
  badges?: string[];
  image?: any;
};

const defaultImage = require('../../public/dnd.jpeg');

export function TodayCard({
  game,
  onPress,
  price = '۵۹,۰۰۰ تومان',
  isPreOrder = false,
  testID,
  badges = ['بازی گروهی', 'دورهمی'],
  image,
}: TodayCardProps): React.ReactElement {
  const display = toDisplayGame(game);
  const resolvedImage = image || (display.thumbnail ? { uri: display.thumbnail } : defaultImage);

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => onPress(game)}
      style={styles.card}
      testID={testID || `today-card-${game.id}`}
      accessibilityRole="button"
      accessibilityLabel={display.title}
    >
      <ImageBackground
        source={resolvedImage}
        style={styles.cardImage}
        imageStyle={styles.cardImageRadius}
        resizeMode="cover"
      >
        {/* Top Text & Badges Overlay */}
        <View style={styles.cardHeader}>
          {/* Badges Row */}
          <View style={styles.badgeRow}>
            {/* Left side (RTL): Category badge */}
            {display.category ? (
              <Badge
                label={display.category}
                color={game.categoryConfig?.color as string || theme.colors.primary}
              />
            ) : null}

            {/* Right side (RTL): Today's Pick / Pre-order badge */}
            <View style={styles.tagBadge}>
              <Ionicons
                name={isPreOrder ? 'calendar-outline' : 'sparkles-sharp'}
                size={12}
                color="#FFFFFF"
                style={styles.badgeIcon}
              />
              <Text style={styles.tagText}>
                {isPreOrder ? 'پیش‌سفارش' : 'پیشنهاد امروز'}
              </Text>
            </View>
          </View>

          {/* Titles */}
          <Text style={styles.cardMainTitle} numberOfLines={2}>
            {display.title}
          </Text>
          <Text style={styles.cardSubtitle} numberOfLines={2}>
            {game.description || 'آموزش ویدئویی بازی سنتی و بومی با کیفیت بالا'}
          </Text>
        </View>

        {/* Translucent Bottom Banner */}
        <View style={styles.cardBottomBanner}>
          {/* Right side (RTL start): App Icon & Info */}
          <View style={styles.bannerRight}>
            <Image source={resolvedImage} style={styles.appIcon} />
            <View style={styles.bannerTextContainer}>
              <Text style={styles.bannerTitle} numberOfLines={1}>
                {display.title}
              </Text>
              <Text style={styles.bannerSubtitle} numberOfLines={1}>
                {display.difficulty ? `سطح: ${display.difficulty}` : 'آموزشی تعاملی'}
              </Text>
              {badges && badges.length > 0 ? (
                <View style={styles.gameBadgesRow}>
                  {badges.map((badge, idx) => (
                    <View key={idx} style={styles.gameFeatureBadge}>
                      <Text style={styles.gameFeatureText}>{badge}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </View>

          {/* Left side (RTL end): Buy / Get Button */}
          <View style={styles.bannerLeft}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => onPress(game)}
              style={styles.buyButton}
              testID={`today-card-buy-${game.id}`}
            >
              <Text style={styles.buyButtonText}>{price}</Text>
            </TouchableOpacity>
            <Text style={styles.purchasePrompt}>خرید مستقیم</Text>
          </View>
        </View>
      </ImageBackground>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    borderRadius: 24,
    backgroundColor: theme.colors.surface,
    // Shadow styling for iOS
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    // Elevation for Android
    elevation: 8,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: 400,
    justifyContent: 'space-between',
  },
  cardImageRadius: {
    borderRadius: 24,
  },
  cardHeader: {
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
    backgroundColor: 'rgba(0, 0, 0, 0.35)', // Dark overlay for text legibility
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  badgeRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  tagBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 122, 0, 0.85)', // Premium orange accent tag
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
  },
  badgeIcon: {
    marginLeft: 4,
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
  },
  cardMainTitle: {
    color: '#FFFFFF',
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.bold,
    lineHeight: 24,
    marginBottom: theme.spacing.xs,
    textAlign: 'right',
  },
  cardSubtitle: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    lineHeight: 16,
    textAlign: 'right',
  },
  cardBottomBanner: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    backgroundColor: 'rgba(26, 26, 34, 0.9)', // Solid-looking dark translucent bar
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  bannerRight: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flex: 1,
  },
  appIcon: {
    width: 52,
    height: 52,
    borderRadius: 12,
    marginLeft: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  bannerTextContainer: {
    flex: 1,
    alignItems: 'flex-end',
    marginRight: 4,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    textAlign: 'right',
  },
  bannerSubtitle: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 11,
    marginTop: 2,
    textAlign: 'right',
  },
  gameBadgesRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    marginTop: 4,
    justifyContent: 'flex-start',
  },
  gameFeatureBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 4,
    marginBottom: 4,
  },
  gameFeatureText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 9,
    fontWeight: theme.typography.weights.bold,
  },
  bannerLeft: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyButton: {
    backgroundColor: theme.colors.primary, // CTA Brand orange color
    borderRadius: theme.radius.round,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
  },
  buyButtonText: {
    color: '#FFFFFF',
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
  },
  purchasePrompt: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 9,
    marginTop: 2,
    textAlign: 'center',
  },
});

export default TodayCard;
