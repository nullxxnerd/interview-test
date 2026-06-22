import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { ValidateAccessRes, Video } from '../api/types';
import { accessGate } from '../utils/videoAccess';
import theme from '../theme/theme';

export type VideoPlayerProps = {
  video: Video;
  access?: ValidateAccessRes | null;
  onProgress?: (seconds: number) => void;
};

export function VideoPlayer({ video, access, onProgress }: VideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  const duration = video.duration || 300; // Default to 5 minutes if missing
  const gate = access ? accessGate(access) : { canPlay: true, message: null };

  // Simulated playback progress timer
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentTime((prev) => {
          const next = prev + 1;
          if (next >= duration) {
            setIsPlaying(false);
            if (timer) clearInterval(timer);
            return duration;
          }
          // Report progress back to parent screen
          onProgress?.(next);
          return next;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, duration, onProgress]);

  const handlePlayToggle = () => {
    setIsPlaying(!isPlaying);
    if (!isPlaying && currentTime === 0) {
      onProgress?.(0);
    }
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  // Access denied: show explanatory warning screen.
  if (!gate.canPlay) {
    return (
      <View style={styles.container}>
        <View style={[styles.surface, styles.surfaceBlocked]} testID="video-player-blocked">
          <Ionicons name="lock-closed" size={44} color={theme.colors.primary} style={styles.lockIcon} />
          <Text style={styles.blockedTitle}>محتوای ویژه</Text>
          <Text style={styles.blockedMessage}>
            {gate.message ?? 'این ویدیو فقط برای کاربران ویژه در دسترس است.'}
          </Text>
        </View>
      </View>
    );
  }

  const progressPercent = (currentTime / duration) * 100;

  return (
    <View style={styles.container}>
      <View style={styles.surface} testID="video-player-surface">
        {/* Top title bar overlay */}
        {!isPlaying && (
          <View style={styles.topBar}>
            <Text style={styles.videoTitleOverlay} numberOfLines={1}>
              {video.title}
            </Text>
          </View>
        )}

        {/* Center play state control */}
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.playerTrigger}
          onPress={handlePlayToggle}
          testID="video-player-play-trigger"
        >
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={48}
            color={theme.colors.textPrimary}
            style={isPlaying ? styles.hiddenControl : styles.centerPlayIcon}
          />
        </TouchableOpacity>

        {/* Bottom controls overlay */}
        <View style={styles.controlsBar}>
          {/* Progress Slider track */}
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
            <View style={[styles.progressHandle, { left: `${progressPercent}%` }]} />
          </View>

          {/* Buttons and timestamps */}
          <View style={styles.controlRow}>
            <View style={styles.rightControls}>
              <TouchableOpacity onPress={handlePlayToggle} testID="video-player-play">
                <Ionicons
                  name={isPlaying ? 'pause-outline' : 'play-outline'}
                  size={24}
                  color={theme.colors.textPrimary}
                />
              </TouchableOpacity>
              <Text style={styles.timeLabel}>
                {formatTime(currentTime)} / {formatTime(duration)}
              </Text>
            </View>

            <View style={styles.leftControls}>
              <Ionicons name="volume-medium-outline" size={22} color={theme.colors.textPrimary} style={styles.iconButton} />
              <Ionicons name="scan-outline" size={20} color={theme.colors.textPrimary} />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  surface: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000000',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  surfaceBlocked: {
    backgroundColor: theme.colors.surfaceElevated,
    padding: theme.spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockIcon: {
    marginBottom: theme.spacing.sm,
  },
  blockedTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xs,
  },
  blockedMessage: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sizes.sm,
    textAlign: 'center',
    lineHeight: 22,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    alignItems: 'flex-end', // RTL title overlay
  },
  videoTitleOverlay: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },
  playerTrigger: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerPlayIcon: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    width: 80,
    height: 80,
    borderRadius: 40,
    textAlign: 'center',
    lineHeight: 80,
    paddingLeft: 4, // Center the triangle offset
  },
  hiddenControl: {
    opacity: 0,
  },
  controlsBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingBottom: theme.spacing.sm,
  },
  progressTrack: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    position: 'relative',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  progressHandle: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
    position: 'absolute',
    top: -3,
    marginLeft: -5,
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeLabel: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.xs,
    marginLeft: theme.spacing.sm,
  },
  leftControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    marginRight: theme.spacing.md,
  },
});

export default VideoPlayer;
