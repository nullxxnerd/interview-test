/**
 * TikTokVideoItem — a full-viewport video item for the vertical swipe player.
 *
 * Renders a single video as a full-screen card inside the paging FlatList.
 * Responsibilities:
 *   - Simulated playback: timer-based progress counter that reports to
 *     `watchHistoryApi.record` while active.
 *   - Access gating: validates access on mount and shows a lock overlay when
 *     the user may not play the video.
 *   - Left sidebar actions: close, favorite, wishlist (RTL layout).
 *   - Bottom info panel: video title, parent game name, description.
 *   - Ultra-thin progress bar at the very bottom edge.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Heart, MessageCircle, Send, Bookmark, X, Play, Lock, Star, Search, Tv, ShoppingBag, Plus, Disc, Music } from 'lucide-react-native';
import { Video as ExpoVideo, ResizeMode } from 'expo-av';
import { useIsFocused } from '@react-navigation/native';

import type { ValidateAccessRes, Video } from '../../api/types';
import videosApi from '../../api/videos.api';
import watchHistoryApi from '../../api/watchHistory.api';
import favoritesApi from '../../api/favorites.api';
import { accessGate } from '../../utils/videoAccess';
import { WATCH_PROGRESS_INTERVAL_MS } from '../../config';
import theme from '../../theme/theme';

// ---------------------------------------------------------------------------
// Comments Mock Data Types and Helpers
// ---------------------------------------------------------------------------

export type Comment = {
  id: string;
  username: string;
  avatarBg: string;
  text: string;
  timeAgo: string;
  likes: number;
  isLiked: boolean;
};

const getBaseLikes = (videoId: string) => {
  const hash = videoId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return (hash % 450) + 120;
};

const getInitialComments = (videoId: string): Comment[] => {
  const hash = videoId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const pool = [
    { username: 'علی_علوی', text: 'بسیار کاربردی و عالی بود، تشکر!', timeAgo: '۲ ساعت پیش', likes: 12 },
    { username: 'سارا.کریمی', text: 'من این بازی رو تو بچگی خیلی دوست داشتم 😍', timeAgo: '۵ ساعت پیش', likes: 8 },
    { username: 'رضا_مردانی', text: 'آموزش خیلی واضح و روان بود.', timeAgo: 'دیروز', likes: 3 },
    { username: 'مریم_احمدی', text: 'میشه بازی‌های دونفره بیشتری بذارید؟', timeAgo: '۲ روز پیش', likes: 15 },
    { username: 'حسین_حسینی', text: 'دمتون گرم، خاطراتمون زنده شد.', timeAgo: '۳ روز پیش', likes: 24 },
    { username: 'نیلوفر_نوری', text: 'خیلی جالب بود، با بچه‌ها حتما بازی می‌کنیم.', timeAgo: '۴ روز پیش', likes: 9 },
  ];
  // Select 3 or 4 comments based on hash
  const count = (hash % 3) + 3; // 3 to 5 comments
  const result: Comment[] = [];
  for (let i = 0; i < count; i++) {
    const idx = (hash + i) % pool.length;
    const item = pool[idx];
    result.push({
      id: `${videoId}-comment-${i}`,
      username: item.username,
      avatarBg: ['#FF7A00', '#58CC02', '#1CB0F6', '#FF4B4B', '#FFC800', '#A855F7'][idx % 6],
      text: item.text,
      timeAgo: item.timeAgo,
      likes: item.likes,
      isLiked: false,
    });
  }
  return result;
};

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type TikTokVideoItemProps = {
  /** The video to display. */
  video: Video;
  /** ID of the parent game (used for favorite/wishlist operations). */
  gameId: string;
  /** Title of the parent game (displayed in the info panel). */
  gameTitle: string;
  /** Whether this item is the currently active (visible) item. */
  isActive: boolean;
  /** Navigation goBack handler. */
  onClose: () => void;
  /** Available layout width for the item. */
  width: number;
  /** Available layout height (excluding tabs and headers). */
  height: number;
  /** View game details/guide handler */
  onViewGuide?: (gameId: string) => void;
  /** Purchase game handler */
  onBuyGame?: (gameTitle: string, price: number) => void;
  /** Search icon press handler */
  onSearchPress?: () => void;
  /** Option to hide the close button on the sidebar */
  hideCloseButton?: boolean;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function TikTokVideoItem({
  video,
  gameId,
  gameTitle,
  isActive,
  onClose,
  width,
  height,
  onViewGuide,
  onBuyGame,
  onSearchPress,
  hideCloseButton,
}: TikTokVideoItemProps): React.ReactElement {

  // -- Access gating -------------------------------------------------------
  const [access, setAccess] = useState<ValidateAccessRes | null>(null);
  const [accessLoading, setAccessLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setAccessLoading(true);
    videosApi
      .validateAccess(video.id)
      .then((res) => {
        if (!cancelled) setAccess(res);
      })
      .catch(() => {
        // If validation fails, assume access granted so playback can attempt
        if (!cancelled) setAccess({ hasAccess: true, message: '' });
      })
      .finally(() => {
        if (!cancelled) setAccessLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [video.id]);

  const gate = access ? accessGate(access) : { canPlay: true, message: null };

  // -- Simulated playback --------------------------------------------------
  const duration = video.duration || 300;
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const progressRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isFocused = useIsFocused();
  const videoRef = useRef<ExpoVideo | null>(null);
  const webVideoRef = useRef<HTMLVideoElement | null>(null);

  // Auto-play when this item becomes active and screen is focused
  useEffect(() => {
    if (isActive && isFocused) {
      if (gate.canPlay && !accessLoading) {
        setIsPlaying(true);
      }
    } else {
      setIsPlaying(false);
      // Reset progress when swiped away
      if (!isActive) {
        setCurrentTime(0);
        progressRef.current = 0;
      }
    }
  }, [isActive, isFocused, accessLoading, gate.canPlay]);

  // Sync isPlaying state to the video player imperatively
  useEffect(() => {
    if (Platform.OS === 'web') {
      if (isPlaying) {
        webVideoRef.current?.play().catch(() => { });
      } else {
        webVideoRef.current?.pause();
      }
      return;
    }

    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.playAsync().catch(() => { });
      } else {
        videoRef.current.pauseAsync().catch(() => { });
      }
    }
  }, [isPlaying]);

  // Playback timer
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentTime((prev) => {
          const next = prev + 1;
          if (next >= duration) {
            setIsPlaying(false);
            if (timer) clearInterval(timer);
            return duration;
          }
          progressRef.current = next;
          return next;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, duration]);

  // Watch-history recording interval
  useEffect(() => {
    if (isPlaying && gate.canPlay) {
      intervalRef.current = setInterval(() => {
        watchHistoryApi.record(video.id, progressRef.current).catch(() => { });
      }, WATCH_PROGRESS_INTERVAL_MS);
    }
    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isPlaying, gate.canPlay, video.id]);

  const handlePlayToggle = useCallback(() => {
    if (!gate.canPlay) return;
    setIsPlaying((prev) => !prev);
  }, [gate.canPlay]);

  // -- Likes & Comments ----------------------------------------------------
  const baseLikes = useRef(getBaseLikes(video.id)).current;
  const [isLiked, setIsLiked] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentModalVisible, setCommentModalVisible] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');

  // Dynamic stable mock price based on video ID
  const mockPrice = useRef(((video.id.split('').reduce((acc: number, c: string) => acc + c.charCodeAt(0), 0) % 5) + 3) * 10000 + 9000).current;

  // Sidebar spring animations scales
  const likeScale = useRef(new Animated.Value(1)).current;
  const favoriteScale = useRef(new Animated.Value(1)).current;
  const commentScale = useRef(new Animated.Value(1)).current;
  const avatarScale = useRef(new Animated.Value(1)).current;

  // Center play indicator animations
  const playScale = useRef(new Animated.Value(1)).current;
  const playOpacity = useRef(new Animated.Value(0)).current;

  // Spinning disc animation value
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 6000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    if (isPlaying) {
      spinValue.setValue(0);
      animation.start();
    } else {
      animation.stop();
    }
    return () => {
      animation.stop();
    };
  }, [isPlaying]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Helper to execute spring scale pops on press
  const animateButton = useCallback((animValue: Animated.Value) => {
    animValue.setValue(0.75);
    Animated.spring(animValue, {
      toValue: 1.0,
      friction: 4,
      tension: 60,
      useNativeDriver: true,
    }).start();
  }, []);

  // Handle center play/pause visual pops
  useEffect(() => {
    if (isPlaying) {
      playScale.setValue(0.85);
      playOpacity.setValue(1);
      Animated.parallel([
        Animated.timing(playScale, {
          toValue: 1.4,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(playOpacity, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.spring(playScale, {
          toValue: 1.0,
          friction: 6,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(playOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    }
  }, [isPlaying]);

  // Load comments & reset like when active video changes
  useEffect(() => {
    setComments(getInitialComments(video.id));
    setIsLiked(false);
  }, [video.id]);

  const toggleLike = useCallback(() => {
    animateButton(likeScale);
    setIsLiked((prev) => !prev);
  }, [animateButton, likeScale]);

  const handleAddComment = useCallback(() => {
    if (!newCommentText.trim()) return;
    const newComment: Comment = {
      id: `comment-${Date.now()}`,
      username: 'کاربر_مهمان',
      avatarBg: theme.colors.primary,
      text: newCommentText.trim(),
      timeAgo: 'الان',
      likes: 0,
      isLiked: false,
    };
    setComments((prev) => [newComment, ...prev]);
    setNewCommentText('');
  }, [newCommentText]);

  const toggleCommentLike = useCallback((commentId: string) => {
    setComments((prev) =>
      prev.map((c) => {
        if (c.id === commentId) {
          return {
            ...c,
            isLiked: !c.isLiked,
            likes: c.isLiked ? c.likes - 1 : c.likes + 1,
          };
        }
        return c;
      })
    );
  }, []);

  // -- Favorite / Wishlist -------------------------------------------------
  const [isFavorite, setIsFavorite] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [favBusy, setFavBusy] = useState(false);
  const [wishBusy, setWishBusy] = useState(false);

  // Check favorite status on mount
  useEffect(() => {
    if (!gameId) return;
    favoritesApi
      .check(gameId)
      .then((res) => setIsFavorite(res.isFavorite))
      .catch(() => { });
  }, [gameId]);

  const toggleFavorite = useCallback(async () => {
    if (favBusy || !gameId) return;
    animateButton(favoriteScale);
    const wasFav = isFavorite;
    setIsFavorite(!wasFav); // optimistic
    setFavBusy(true);
    try {
      if (wasFav) {
        await favoritesApi.remove(gameId);
      } else {
        await favoritesApi.add(gameId);
      }
    } catch {
      setIsFavorite(wasFav); // revert
    } finally {
      setFavBusy(false);
    }
  }, [favBusy, gameId, isFavorite, animateButton, favoriteScale]);

  const toggleWishlist = useCallback(async () => {
    if (wishBusy) return;
    setIsWishlisted((prev) => !prev); // optimistic (no backend wishlist toggle endpoint)
    setWishBusy(true);
    // The favorites API doubles as the wishlist mechanism in this app
    setTimeout(() => setWishBusy(false), 300);
  }, [wishBusy]);

  const handleCommentPress = useCallback(() => {
    animateButton(commentScale);
    setCommentModalVisible(true);
  }, [animateButton, commentScale]);

  const handleAvatarPress = useCallback(() => {
    animateButton(avatarScale);
    onViewGuide?.(gameId);
  }, [animateButton, avatarScale, onViewGuide, gameId]);

  // -- Helpers -------------------------------------------------------------
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = Math.floor(secs % 60);
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  // -- Render --------------------------------------------------------------

  // Loading state
  if (accessLoading) {
    return (
      <View style={[styles.container, { width, height }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  // Access denied — lock overlay
  if (!gate.canPlay) {
    return (
      <View style={[styles.container, { width, height }]} testID="tiktok-item-locked">
        <View style={styles.lockOverlay}>
          <View style={styles.lockIconCircle}>
            <Lock size={48} color={theme.colors.primary} />
          </View>
          <Text style={styles.lockTitle}>محتوای ویژه</Text>
          <Text style={styles.lockMessage}>
            {gate.message ?? 'این ویدیو فقط برای کاربران ویژه در دسترس است.'}
          </Text>
        </View>

        {/* Close button even on locked screen */}
        {!hideCloseButton && (
          <TouchableOpacity
            onPress={onClose}
            style={styles.topCloseButton}
            testID="tiktok-close"
          >
            <X size={26} color="#fff" />
          </TouchableOpacity>
        )}

        {/* Bottom info */}
        <View style={styles.bottomPanel}>
          <Text style={styles.infoTitle} numberOfLines={1}>
            {video.title}
          </Text>
          <TouchableOpacity onPress={() => onViewGuide?.(gameId)} activeOpacity={0.7}>
            <Text style={styles.infoHandle} numberOfLines={1}>
              {gameTitle}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { width, height }]} testID="tiktok-item">
      {/* Real Video Player playing test.mp4 by default */}
      {isActive && gate.canPlay && (
        <View style={styles.videoWrapper}>
          {Platform.OS === 'web' ? (
            <video
              ref={webVideoRef}
              src="/test.mp4"
              loop
              playsInline
              style={{
                width: '100%',
                height: '100%',
                display: 'block',
                backgroundColor: '#000',
                objectFit: 'contain',
              }}
              onTimeUpdate={(event) => {
                setCurrentTime(Math.floor(event.currentTarget.currentTime));
              }}
            />
          ) : (
            <ExpoVideo
              ref={videoRef}
              source={require('../../../public/test.mp4')}
              rate={1.0}
              volume={1.0}
              isMuted={false}
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay={isPlaying}
              isLooping
              style={[styles.videoPlayer, { width, height }]}
              onPlaybackStatusUpdate={(status) => {
                if (status.isLoaded) {
                  setCurrentTime(Math.floor(status.positionMillis / 1000));
                }
              }}
            />
          )}
        </View>
      )}

      {/* Tap-to-toggle playback */}
      <TouchableOpacity
        activeOpacity={1}
        style={styles.playTrigger}
        onPress={handlePlayToggle}
        testID="tiktok-play-trigger"
      >
        {/* Center play/pause indicator — animated scale and opacity */}
        <Animated.View
          style={[
            styles.centerPlayCircle,
            {
              transform: [{ scale: playScale }],
              opacity: playOpacity,
            },
          ]}
          pointerEvents="none"
        >
          <Play size={52} color="#fff" fill="#fff" style={{ marginLeft: 6 }} />
        </Animated.View>
      </TouchableOpacity>

      {/* Top Navigation Overlay */}
      <View style={styles.topHeader}>
        <TouchableOpacity onPress={onSearchPress} style={styles.topHeaderIcon} testID="tiktok-search-button">
          <Search size={22} color="#fff" />
        </TouchableOpacity>
        <View style={styles.topHeaderTabs}>
          <TouchableOpacity style={[styles.topHeaderTab, styles.topHeaderTabActive]}>
            <Text style={[styles.topHeaderTabText, styles.topHeaderTabTextActive]}>برای شما</Text>
          </TouchableOpacity>
          <Text style={styles.topHeaderTabDivider}>|</Text>
          <TouchableOpacity style={styles.topHeaderTab}>
            <Text style={styles.topHeaderTabText}>دنبال می‌کنید</Text>
          </TouchableOpacity>
        </View>

        {hideCloseButton ? (
          <TouchableOpacity style={styles.topHeaderIcon}>
            <Tv size={22} color="#fff" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={onClose}
            style={styles.topHeaderIcon}
            testID="tiktok-close"
          >
            <X size={22} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      {/* Action sidebar (visually floats on the right edge, bottom-aligned) */}
      <View style={styles.sidebar}>
        {/* Game/Creator Avatar with Orange Plus badge */}
        <Animated.View style={{ transform: [{ scale: avatarScale }] }}>
          <TouchableOpacity
            onPress={handleAvatarPress}
            activeOpacity={0.8}
            style={styles.profileContainer}
          >
            <View style={styles.profileAvatarBorder}>
              <View style={[styles.profileAvatar, { backgroundColor: theme.colors.primary }]}>
                <Text style={styles.profileAvatarLetter}>
                  {gameTitle.substring(0, 1)}
                </Text>
              </View>
            </View>
            <View style={styles.profilePlusIcon}>
              <Plus size={10} color="#fff" strokeWidth={4} />
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* Like action */}
        <Animated.View style={{ transform: [{ scale: likeScale }] }}>
          <TouchableOpacity
            onPress={toggleLike}
            style={styles.sidebarAction}
            testID="tiktok-like"
            activeOpacity={0.7}
          >
            <View style={styles.iconCircle}>
              <Heart
                size={24}
                color={isLiked ? '#FF3040' : '#fff'}
                fill={isLiked ? '#FF3040' : 'transparent'}
              />
            </View>
            <Text style={styles.sidebarLabel}>
              {isLiked ? (baseLikes + 1) : baseLikes}K
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Comments trigger */}
        <Animated.View style={{ transform: [{ scale: commentScale }] }}>
          <TouchableOpacity
            onPress={handleCommentPress}
            style={styles.sidebarAction}
            testID="tiktok-comments"
            activeOpacity={0.7}
          >
            <View style={styles.iconCircle}>
              <MessageCircle size={24} color="#fff" />
            </View>
            <Text style={styles.sidebarLabel}>
              {comments.length}
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Favorite (Star) */}
        <Animated.View style={{ transform: [{ scale: favoriteScale }] }}>
          <TouchableOpacity
            onPress={toggleFavorite}
            style={styles.sidebarAction}
            disabled={favBusy}
            testID="tiktok-favorite"
            activeOpacity={0.7}
          >
            <View style={styles.iconCircle}>
              <Star
                size={24}
                color={isFavorite ? '#FFDF00' : '#fff'}
                fill={isFavorite ? '#FFDF00' : 'transparent'}
              />
            </View>
            <Text style={styles.sidebarLabel}>
              {isFavorite ? 'نشان شده' : 'نشان'}
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Spinning Music Disc */}
        <Animated.View style={[styles.musicDiscContainer, { transform: [{ rotate: spin }] }]}>
          <View style={styles.musicDiscOuter}>
            <View style={[styles.musicDiscInner, { backgroundColor: theme.colors.primary }]}>
              <Music size={12} color="#fff" />
            </View>
          </View>
        </Animated.View>
      </View>

      {/* Bottom info & promotion panels (aligned left in RTL visually) */}
      <View style={styles.bottomPanel}>
        {/* Repost Badge */}
        <View style={styles.repostBanner}>
          <View style={styles.repostIconCircle}>
            <Send size={10} color="#58CC02" style={{ transform: [{ rotate: '180deg' }] }} />
          </View>
          <Text style={styles.repostText}>شما این ویدیو را بازنشر کردید</Text>
        </View>

        {/* Info Text Card with subtle semi-transparent background for readability */}
        <View style={styles.infoTextContainer}>
          {/* Handle / User Name */}
          <TouchableOpacity onPress={handleAvatarPress} activeOpacity={0.7}>
            <Text style={styles.infoHandle}>@jamjoys_{gameTitle.replace(/\s+/g, '')}</Text>
          </TouchableOpacity>

          {/* Description / Caption */}
          <Text style={styles.infoTitle} numberOfLines={1}>
            {video.title}
          </Text>
          {video.description ? (
            <Text style={styles.infoDescription} numberOfLines={2}>
              {video.description} ... بیشتر
            </Text>
          ) : null}

          {/* Time/duration pill */}
          <View style={styles.timeBadge}>
            <Text style={styles.timeLabel}>
              {formatTime(currentTime)} / {formatTime(duration)}
            </Text>
          </View>
        </View>

        {/* Minimal checkout CTA */}
        <View style={styles.unifiedPromoCard}>
          <TouchableOpacity
            style={styles.unifiedPromoBuyBtn}
            onPress={() => onBuyGame?.(gameTitle, mockPrice)}
            activeOpacity={0.8}
            testID="tiktok-promo-cta"
          >
            <ShoppingBag size={15} color="#fff" style={styles.unifiedPromoBuyIcon} />
            <View style={styles.unifiedPromoBuyCopy}>
              <Text style={styles.unifiedPromoBuyText}>خرید بازی</Text>
              <Text style={styles.unifiedPromoPriceText}>{mockPrice.toLocaleString('fa-IR')} ت</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Slide-up Comments Modal */}
      <Modal
        visible={commentModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCommentModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={styles.modalDismissTrigger}
            activeOpacity={1}
            onPress={() => setCommentModalVisible(false)}
          />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalContent}
          >
            {/* Grab handle/Drag line */}
            <View style={styles.modalDragHandle} />

            {/* Header */}
            <View style={styles.modalHeader}>
              <View style={{ width: 28 }} />
              <Text style={styles.modalTitle}>نظرات ({comments.length})</Text>
              <TouchableOpacity
                onPress={() => setCommentModalVisible(false)}
                style={styles.modalCloseButton}
              >
                <X size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Comments List */}
            <FlatList
              data={comments}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.commentListContent}
              renderItem={({ item }) => (
                <View style={styles.commentRow}>
                  {/* Avatar (rightmost) */}
                  <View style={[styles.commentAvatar, { backgroundColor: item.avatarBg }]}>
                    <Text style={styles.commentAvatarText}>
                      {item.username.substring(0, 1)}
                    </Text>
                  </View>

                  {/* Body text & username (middle) */}
                  <View style={styles.commentBody}>
                    <View style={styles.commentHeaderRow}>
                      <Text style={styles.commentUsername}>{item.username}</Text>
                      <Text style={styles.commentTime}>{item.timeAgo}</Text>
                    </View>
                    <Text style={styles.commentText}>{item.text}</Text>
                  </View>

                  {/* Heart like for comment (leftmost) */}
                  <TouchableOpacity
                    onPress={() => toggleCommentLike(item.id)}
                    style={styles.commentLikeButton}
                  >
                    <Heart
                      size={14}
                      color={item.isLiked ? '#FF3040' : theme.colors.textMuted}
                      fill={item.isLiked ? '#FF3040' : 'transparent'}
                    />
                    <Text style={[
                      styles.commentLikeCount,
                      { color: item.isLiked ? '#FF3040' : theme.colors.textMuted }
                    ]}>
                      {item.likes}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
              ListEmptyComponent={
                <View style={styles.emptyCommentsContainer}>
                  <MessageCircle size={48} color={theme.colors.textMuted} />
                  <Text style={styles.emptyCommentsText}>هنوز نظری ثبت نشده است.</Text>
                </View>
              }
            />

            {/* Comment input area */}
            <View style={styles.commentInputContainer}>
              {/* Current user avatar (rightmost) */}
              <View style={[styles.commentAvatar, { backgroundColor: theme.colors.primary }]}>
                <Text style={styles.commentAvatarText}>ک</Text>
              </View>

              {/* TextInput (middle) */}
              <TextInput
                value={newCommentText}
                onChangeText={setNewCommentText}
                placeholder="افزودن نظر..."
                placeholderTextColor={theme.colors.textMuted}
                style={styles.commentTextInput}
                textAlign="right"
              />

              {/* Send Button (leftmost) */}
              <TouchableOpacity
                onPress={handleAddComment}
                disabled={!newCommentText.trim()}
                style={[
                  styles.commentSendButton,
                  newCommentText.trim() ? styles.commentSendButtonActive : styles.commentSendButtonInactive
                ]}
              >
                <View style={{ transform: [{ scaleX: -1 }] }}>
                  <Send
                    size={18}
                    color={newCommentText.trim() ? '#fff' : theme.colors.textMuted}
                  />
                </View>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Ultra-thin progress bar at the very bottom */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1A1A2E',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },

  // -- Play trigger (full screen) -------------------------------------------
  videoWrapper: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  videoPlayer: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
  },
  playTrigger: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  centerPlayCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // -- Lock overlay ---------------------------------------------------------
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(247, 247, 248, 0.95)',
    zIndex: 2,
    paddingHorizontal: 32,
  },
  lockIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255, 122, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  lockTitle: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  lockMessage: {
    fontSize: theme.typography.sizes.md,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },

  sidebar: {
    position: 'absolute',
    right: 12,
    bottom: 95,
    justifyContent: 'flex-end',
    alignItems: 'center',
    zIndex: 10,
    gap: 16,
  },
  sidebarAction: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 50,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 4,
  },
  sidebarLabel: {
    fontSize: 10,
    color: '#fff',
    marginTop: 4,
    fontWeight: '700',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  topCloseButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 36,
    right: 16,
    zIndex: 100,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },

  // -- Profile Circle Stack -------------------------------------------------
  profileContainer: {
    width: 50,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  profileAvatarBorder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileAvatarLetter: {
    color: '#fff',
    fontSize: 16,
    fontWeight: theme.typography.weights.bold,
  },
  profilePlusIcon: {
    position: 'absolute',
    bottom: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#1A1A2E',
  },

  // -- Top Header Navigation Bar --------------------------------------------
  topHeader: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 36,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 100,
  },
  topHeaderIcon: {
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.15)',
    borderRadius: 20,
  },
  topHeaderTabs: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  topHeaderTab: {
    paddingHorizontal: 8,
  },
  topHeaderTabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#fff',
    paddingBottom: 4,
  },
  topHeaderTabDivider: {
    color: 'rgba(255,255,255,0.4)',
    marginHorizontal: 6,
    fontSize: 12,
  },
  topHeaderTabText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    fontWeight: theme.typography.weights.semibold,
  },
  topHeaderTabTextActive: {
    color: '#fff',
  },

  // -- Spinning Music Disk --------------------------------------------------
  musicDiscContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  musicDiscOuter: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#111',
    borderWidth: 4,
    borderColor: '#2D2D3D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  musicDiscInner: {
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // -- Bottom info & promotion panels (swapped left visually) --------------
  bottomPanel: {
    position: 'absolute',
    bottom: 80,
    left: 12,
    right: 80,
    zIndex: 10,
    alignItems: 'flex-end', // RTL
  },
  infoTextContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignSelf: 'stretch',
    alignItems: 'flex-end',
    marginTop: 6,
  },
  infoHandle: {
    color: theme.colors.primary, // Orange brand color
    fontSize: 15,
    fontWeight: theme.typography.weights.bold,
    textAlign: 'right',
    marginBottom: 4,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  infoTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: '#fff',
    textAlign: 'right',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  infoDescription: {
    fontSize: theme.typography.sizes.sm,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'right',
    marginTop: 4,
    lineHeight: 18,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  timeBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  timeLabel: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '600',
  },

  // -- Repost & Location Promotion Tags -------------------------------------
  repostBanner: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: 'rgba(88, 204, 2, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(88, 204, 2, 0.3)',
    marginBottom: 8,
    alignSelf: 'flex-end',
  },
  repostIconCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(88, 204, 2, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  repostText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: theme.typography.weights.semibold,
  },

  // -- Unified Promotion Card -----------------------------------------------
  unifiedPromoCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.38)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    padding: 6,
    marginTop: 10,
    alignSelf: 'stretch',
  },
  unifiedPromoInfo: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unifiedPromoIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 122, 0, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  unifiedPromoTextContainer: {
    alignItems: 'flex-end',
    flex: 1,
  },
  unifiedPromoGameTitle: {
    fontSize: 13,
    fontWeight: theme.typography.weights.bold,
    color: '#fff',
    textAlign: 'right',
  },
  unifiedPromoSubtext: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'right',
    marginTop: 2,
  },
  unifiedPromoDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: 8,
  },
  unifiedPromoBuyBtn: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 122, 0, 0.92)',
    borderRadius: 9,
    minHeight: 42,
    paddingVertical: 7,
    paddingHorizontal: 11,
  },
  unifiedPromoBuyIcon: {
    marginLeft: 8,
  },
  unifiedPromoBuyCopy: {
    alignItems: 'flex-end',
  },
  unifiedPromoBuyText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: theme.typography.weights.bold,
    lineHeight: 17,
  },
  unifiedPromoPriceText: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontSize: 11,
    fontWeight: theme.typography.weights.medium,
    lineHeight: 15,
  },

  // -- Progress bar ---------------------------------------------------------
  progressTrack: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    zIndex: 20,
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },

  // -- Comments Modal ------------------------------------------------------
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalDismissTrigger: {
    flex: 1,
  },
  modalContent: {
    backgroundColor: theme.colors.surfaceElevated,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    height: '65%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  modalDragHandle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignSelf: 'center',
    marginTop: 10,
  },
  modalHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
  commentListContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  commentRow: {
    flexDirection: 'row-reverse',
    marginBottom: theme.spacing.lg,
    alignItems: 'flex-start',
  },
  commentAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
    marginLeft: theme.spacing.md,
  },
  commentAvatarText: {
    color: '#fff',
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
  },
  commentBody: {
    flex: 1,
    marginLeft: theme.spacing.md,
    alignItems: 'flex-end',
  },
  commentHeaderRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 4,
  },
  commentUsername: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
  },
  commentTime: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textMuted,
    marginRight: theme.spacing.sm,
  },
  commentText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textSecondary,
    textAlign: 'right',
    lineHeight: 20,
  },
  commentLikeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    marginTop: 4,
  },
  commentLikeCount: {
    fontSize: 10,
    marginTop: 2,
    textAlign: 'center',
  },
  emptyCommentsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyCommentsText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textMuted,
    marginTop: 12,
  },
  commentInputContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceElevated,
  },
  commentTextInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.lg,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.sm,
    textAlign: 'right',
    marginLeft: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  commentSendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  commentSendButtonActive: {
    backgroundColor: theme.colors.primary,
  },
  commentSendButtonInactive: {
    backgroundColor: 'transparent',
  },
});

export default TikTokVideoItem;
