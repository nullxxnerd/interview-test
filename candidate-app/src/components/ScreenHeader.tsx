import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import theme from '@/theme/theme';

export type ScreenHeaderProps = {
  title: string;
  onBack?: () => void;
  showBack?: boolean;
  testID?: string;
};

export function ScreenHeader({ title, onBack, showBack = true, testID }: ScreenHeaderProps): React.ReactElement {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { paddingTop: insets.top + 12 }]} testID={testID}>
      <View style={styles.inner}>
        <View style={styles.right}>
          {showBack ? (
            <TouchableOpacity
              onPress={onBack}
              style={styles.backButton}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="بازگشت"
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color={theme.colors.textPrimary}
                style={styles.backIcon}
              />
            </TouchableOpacity>
          ) : (
            <View style={styles.backButtonPlaceholder} />
          )}
        </View>

        <Text style={styles.title}>{title}</Text>

        <View style={styles.left} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingTop: 12,
    paddingBottom: theme.spacing.sm,
    width: '100%',
  },
  inner: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
  },
  right: {
    width: 40,
    alignItems: 'flex-end',
  },
  left: {
    width: 40,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
  },
  backButtonPlaceholder: {
    width: 40,
    height: 40,
  },
  backIcon: {
    transform: [{ rotate: '180deg' }],
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    writingDirection: 'rtl',
  },
});

export default ScreenHeader;
