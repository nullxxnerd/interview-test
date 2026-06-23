/**
 * VideoPlayerScreen — Full-Screen Paged TikTok-Style Video Player.
 *
 * Replaces the previous single-video detail view with a vertical-swipe paging
 * player. On mount the screen:
 *
 *   1. Reads `initialVideoId` from route params.
 *   2. Fetches all games via `gamesApi.list()` and extracts every video (with a
 *      back-reference to the parent game). Duplicates are filtered out.
 *   3. Sorts the list so the initial video appears first.
 *   4. Renders a `FlatList` with `pagingEnabled` for snap-scrolling.
 *
 * Only the currently visible video plays (determined via
 * `onViewableItemsChanged`); all others are paused with progress reset.
 *
 * Navigation headers and the bottom tab bar are hidden (configured in
 * `AppTabs.tsx`) for a fully immersive theater-mode experience.
 */

import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  View,
  useWindowDimensions,
  type ViewabilityConfig,
  type ViewToken,
} from 'react-native';

import type { Game, Paginated, Video } from '../../api/types';
import gamesApi from '../../api/games.api';
import StateView from '../../components/StateView';
import { TikTokVideoItem } from './TikTokVideoItem';
import type { ApiError } from '../../api/types';
import theme from '../../theme/theme';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** A video enriched with parent-game context for display in the swipe feed. */
type FeedVideo = {
  video: Video;
  gameId: string;
  gameTitle: string;
};

/**
 * Loosely-typed navigation props. The screen only depends on
 * `route.params.videoId`.
 */
export type VideoPlayerScreenProps = {
  route?: { params?: { videoId?: string; id?: string } };
  navigation?: any;
};

/** Read the target video id from loosely-typed route params. */
function readVideoId(props: VideoPlayerScreenProps): string | undefined {
  const params = props?.route?.params;
  return params?.videoId ?? params?.id;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Extracts all videos from the games response, deduplicates by video id, and
 * sorts so that `initialVideoId` appears first. Each video carries a reference
 * to its parent game (id + title).
 */
function buildFeed(
  gamesData: Paginated<Game> | Game[],
  initialVideoId: string | undefined
): FeedVideo[] {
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

  // Place the initial video first
  if (initialVideoId) {
    const idx = feed.findIndex((f) => f.video.id === initialVideoId);
    if (idx > 0) {
      const [item] = feed.splice(idx, 1);
      feed.unshift(item);
    }
  }

  return feed;
}

// ---------------------------------------------------------------------------
// Viewability config (stable reference to avoid FlatList warnings)
// ---------------------------------------------------------------------------

const VIEWABILITY_CONFIG: ViewabilityConfig = {
  itemVisiblePercentThreshold: 50,
};

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export function VideoPlayerScreen(
  props: VideoPlayerScreenProps
): React.ReactElement {
  const initialVideoId = readVideoId(props);
  const [containerSize, setContainerSize] = useState<{ width: number; height: number } | null>(null);

  const [feed, setFeed] = useState<FeedVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | undefined>(
    initialVideoId
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const gamesData = await gamesApi.list({ limit: 100 });
      const built = buildFeed(gamesData, initialVideoId);
      setFeed(built);
      if (built.length > 0) {
        setActiveVideoId(built[0].video.id);
      }
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setLoading(false);
    }
  }, [initialVideoId]);

  useEffect(() => {
    load();
  }, [load]);

  // Handle close/back
  const handleClose = useCallback(() => {
    if (props.navigation?.goBack) {
      props.navigation.goBack();
    }
  }, [props.navigation]);

  // Navigate to game details (guide)
  const handleViewGuide = useCallback((gameId: string) => {
    props.navigation?.navigate('GameDetail', { slugOrId: gameId });
  }, [props.navigation]);

  // Handle simulated purchase confirmation alert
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

  // Viewability tracking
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

  // Stable key extractor
  const keyExtractor = useCallback(
    (item: FeedVideo) => item.video.id,
    []
  );

  // Item renderer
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
      />
    ),
    [activeVideoId, handleClose, containerSize, handleViewGuide, handleBuyGame]
  );

  const itemHeight = containerSize?.height ?? 600;

  // Item layout for getItemLayout (improves scroll perf + initialScrollIndex)
  const getItemLayout = useCallback(
    (_data: unknown, index: number) => ({
      length: itemHeight,
      offset: itemHeight * index,
      index,
    }),
    [itemHeight]
  );

  // Stable snapToInterval for consistency
  const snapToInterval = useMemo(() => itemHeight, [itemHeight]);

  return (
    <View style={styles.screenOuter}>
      <View
        style={styles.screen}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setContainerSize({ width, height });
        }}
      >
        {containerSize !== null && (
          <StateView loading={loading} error={error} onRetry={load}>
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
              testID="video-player-screen"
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

export default VideoPlayerScreen;
