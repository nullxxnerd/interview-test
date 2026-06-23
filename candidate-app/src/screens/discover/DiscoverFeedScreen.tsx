/**
 * DiscoverFeedScreen — TikTok-Style Infinite Scrolling Paging Video Feed.
 *
 * This screen displays an immersive vertical-swipe paging feed of all videos from games.
 * Users can scroll through games, view their guides, and simulate purchases.
 */

import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  View,
  type ViewabilityConfig,
  type ViewToken,
} from 'react-native';

import type { Game, Paginated, Video, ApiError } from '../../api/types';
import gamesApi from '../../api/games.api';
import StateView from '../../components/StateView';
import { TikTokVideoItem } from '../video/TikTokVideoItem';
import theme from '../../theme/theme';

type FeedVideo = {
  video: Video;
  gameId: string;
  gameTitle: string;
};

export type DiscoverFeedScreenProps = {
  navigation: any;
};

/** Extracts all videos from games, deduplicates, and structures them for the feed. */
function buildFeed(gamesData: Paginated<Game> | Game[]): FeedVideo[] {
  const games: Game[] = Array.isArray(gamesData) ? gamesData : gamesData.data;
  const seen = new Set<string>();
  const feed: FeedVideo[] = [];

  for (const game of games) {
    for (const video of game.videos ?? []) {
      if (!seen.has(video.id)) {
        seen.add(video.id);
        feed.push({ video, gameId: game.id, gameTitle: game.title });
      }
    }
  }
  return feed;
}

const VIEWABILITY_CONFIG: ViewabilityConfig = {
  itemVisiblePercentThreshold: 50,
};

export function DiscoverFeedScreen({ navigation }: DiscoverFeedScreenProps): React.ReactElement {
  const [containerSize, setContainerSize] = useState<{ width: number; height: number } | null>(null);
  const [feed, setFeed] = useState<FeedVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | undefined>(undefined);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const gamesData = await gamesApi.list({ limit: 100 });
      const built = buildFeed(gamesData);
      setFeed(built);
      if (built.length > 0) {
        setActiveVideoId(built[0].video.id);
      }
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setLoading(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  // If the user clicks close on the feed, redirect them to the Catalog/Home screen.
  const handleClose = useCallback(() => {
    navigation.navigate('CatalogTab');
  }, [navigation]);

  // Navigate to game details/guide.
  const handleViewGuide = useCallback((gameId: string) => {
    navigation.navigate('GameDetail', { slugOrId: gameId });
  }, [navigation]);

  // Display simulated purchase confirmation.
  const handleBuyGame = useCallback((gameTitle: string, price: number) => {
    Alert.alert(
      'تایید خرید بازی',
      `آیا مایل به خرید بازی «${gameTitle}» به قیمت ${price.toLocaleString('fa-IR')} تومان هستید؟`,
      [
        { text: 'انصراف', style: 'cancel' },
        {
          text: 'بله، خرید',
          onPress: () => {
            Alert.alert('خرید موفقیت‌آمیز', `بازی «${gameTitle}» با موفقیت خریداری شد.`);
          },
        },
      ],
      { cancelable: true }
    );
  }, []);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0) {
        const first = viewableItems[0];
        const item = first.item as FeedVideo;
        if (item?.video?.id) {
          setActiveVideoId(item.video.id);
        }
      }
    }
  ).current;

  const keyExtractor = useCallback((item: FeedVideo) => item.video.id, []);

  const handleSearchPress = useCallback(() => {
    navigation.navigate('CatalogTab');
  }, [navigation]);

  const renderItem = useCallback(
    ({ item }: { item: FeedVideo }) => (
      <TikTokVideoItem
        video={item.video}
        gameId={item.gameId}
        gameTitle={item.gameTitle}
        isActive={item.video.id === activeVideoId}
        onClose={handleClose}
        width={containerSize?.width ?? 430}
        height={containerSize?.height ?? 600}
        onViewGuide={handleViewGuide}
        onBuyGame={handleBuyGame}
        onSearchPress={handleSearchPress}
        hideCloseButton={true}
      />
    ),
    [activeVideoId, handleClose, containerSize, handleViewGuide, handleBuyGame, handleSearchPress]
  );

  const itemHeight = containerSize?.height ?? 600;

  const getItemLayout = useCallback(
    (_data: unknown, index: number) => ({
      length: itemHeight,
      offset: itemHeight * index,
      index,
    }),
    [itemHeight]
  );

  const snapToInterval = useMemo(() => itemHeight, [itemHeight]);

  return (
    <View style={styles.screenOuter}>
      <View
        style={styles.screen}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setContainerSize({ width, height });
        }}
        testID="discover-feed-screen"
      >
        {containerSize !== null && (
          <StateView loading={loading} error={error} onRetry={loadFeed}>
            <FlatList
              data={feed}
              keyExtractor={keyExtractor}
              renderItem={renderItem}
              pagingEnabled
              showsVerticalScrollIndicator={false}
              decelerationRate="fast"
              snapToInterval={snapToInterval}
              snapToAlignment="start"
              disableIntervalMomentum={true}
              onViewableItemsChanged={onViewableItemsChanged}
              viewabilityConfig={VIEWABILITY_CONFIG}
              getItemLayout={getItemLayout}
              initialScrollIndex={0}
              testID="discover-feed-list"
              maxToRenderPerBatch={3}
              windowSize={3}
              style={{ flex: 1, height: containerSize.height }}
            />
          </StateView>
        )}
      </View>
    </View>
  );
}

/** Mobile-like max width for the video player on web/tablet */
const MAX_PLAYER_WIDTH = 430;

const styles = StyleSheet.create({
  screenOuter: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
  },
  screen: {
    flex: 1,
    width: '100%' as any,
    maxWidth: MAX_PLAYER_WIDTH,
    backgroundColor: theme.colors.background,
    overflow: 'hidden',
  },
});

export default DiscoverFeedScreen;
