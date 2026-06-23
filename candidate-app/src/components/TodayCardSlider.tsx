import React, { useState, useEffect, useRef } from 'react';
import {
  Dimensions,
  FlatList,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import TodayCard from './TodayCard';
import type { Game } from '../api/types';
import theme from '../theme/theme';

const screenWidth = Math.round(Dimensions.get('window').width);

const dndImage = { uri: 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=400' };
const partyGame2 = { uri: 'https://images.unsplash.com/photo-1606167668584-78701c57f13d?w=400' };
const partyGame3 = { uri: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=400' };
const partyGame4 = { uri: 'https://images.unsplash.com/photo-1585504198199-20277593b94f?w=400' };

export type TodayCardSliderProps = {
  filteredGames: Game[];
  allFeaturedGames: Game[];
  onPressGame: (game: Game) => void;
};

export function TodayCardSlider({
  filteredGames,
  allFeaturedGames,
  onPressGame,
}: TodayCardSliderProps): React.ReactElement {
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const flatListRef = useRef<FlatList<Game>>(null);
  const dragStartOffset = useRef<number>(0);

  useEffect(() => {
    setActiveSlideIndex(0);
    flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [filteredGames]);

  const getGameBadges = (index: number) => {
    const badgeSets = [
      ['بازی گروهی', 'دورهمی', 'سنتی'],
      ['بازی دونفره', 'معمایی', 'فکری'],
      ['بازی گروهی', 'دورهمی', 'هیجانی'],
      ['بازی دونفره', 'تمرکزی', 'خانوادگی']
    ];
    return badgeSets[index % badgeSets.length];
  };

  const getGameImage = (index: number, badges: string[], thumbnail: string | null) => {
    if (badges.includes('دورهمی')) {
      const partyImages = [partyGame2, partyGame3, partyGame4];
      return partyImages[index % partyImages.length];
    }
    return thumbnail ? { uri: thumbnail } : dndImage;
  };

  const isWeb = Platform.OS === 'web';

  return (
    <View style={styles.sliderSection}>
      <FlatList
        ref={flatListRef}
        data={filteredGames}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled={isWeb}
        showsHorizontalScrollIndicator={false}
        inverted={true}
        decelerationRate="fast"
        scrollEventThrottle={16}
        getItemLayout={(_, index) => ({
          length: screenWidth,
          offset: screenWidth * index,
          index,
        })}
        onScroll={(event) => {
          const slideWidth = event.nativeEvent.layoutMeasurement.width || screenWidth;
          const offset = Math.abs(event.nativeEvent.contentOffset.x);
          const index = Math.round(offset / slideWidth);
          if (index >= 0 && index < filteredGames.length) {
            setActiveSlideIndex(index);
          }
        }}
        onScrollBeginDrag={!isWeb ? (event) => {
          dragStartOffset.current = Math.abs(event.nativeEvent.contentOffset.x);
        } : undefined}
        onScrollEndDrag={!isWeb ? (event) => {
          const dragEndOffset = Math.abs(event.nativeEvent.contentOffset.x);
          const diff = dragEndOffset - dragStartOffset.current;
          const currentIndex = Math.round(dragStartOffset.current / screenWidth);
          
          let targetIndex = currentIndex;
          if (diff > 10) {
            targetIndex = Math.min(Math.max(0, filteredGames.length - 1), currentIndex + 1);
          } else if (diff < -10) {
            targetIndex = Math.max(0, currentIndex - 1);
          }
          
          requestAnimationFrame(() => {
            flatListRef.current?.scrollToIndex({
              index: targetIndex,
              animated: true,
            });
          });
        } : undefined}
        renderItem={({ item }) => {
          const originalIndex = allFeaturedGames.findIndex((g) => g.id === item.id);
          const priceOptions = ['۳۹,۰۰۰ تومان', '۵۹,۰۰۰ تومان', '۷۹,۰۰۰ تومان', 'رایگان'];
          const price = priceOptions[originalIndex % priceOptions.length];
          const isPreOrder = originalIndex % 3 === 1;
          const badges = getGameBadges(originalIndex);
          const gameImage = getGameImage(originalIndex, badges, item.thumbnail);

          return (
            <View style={styles.todaySlideWrapper}>
              <TodayCard
                game={item}
                onPress={onPressGame}
                price={price}
                isPreOrder={isPreOrder}
                badges={badges}
                image={gameImage}
                testID={`discover-featured-${item.id}`}
              />
            </View>
          );
        }}
      />
      {/* Pagination Dots */}
      {filteredGames.length > 1 && (
        <View style={styles.paginationDotsContainer}>
          {filteredGames.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.paginationDot,
                activeSlideIndex === idx && styles.paginationDotActive,
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sliderSection: {
    marginTop: theme.spacing.md,
  },
  todaySlideWrapper: {
    width: screenWidth,
  },
  paginationDotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    gap: 6,
  },
  paginationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D1D1D6',
  },
  paginationDotActive: {
    width: 16,
    backgroundColor: theme.colors.primary,
  },
});

export default TodayCardSlider;
