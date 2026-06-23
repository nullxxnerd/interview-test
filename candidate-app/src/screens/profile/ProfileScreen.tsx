import React, { useCallback, useEffect, useState } from 'react';
import {
  Animated,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import * as authApi from '../../api/auth.api';
import * as usersApi from '../../api/users.api';
import { useAuthStore } from '../../store/authStore';
import { StateView, getErrorMessage } from '../../components/StateView';
import type { ApiError, AuthUser } from '../../api/types';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import theme from '../../theme/theme';

function toApiError(err: unknown): ApiError {
  if (
    err &&
    typeof err === 'object' &&
    'status' in err &&
    'message' in err &&
    typeof (err as ApiError).status === 'number'
  ) {
    return err as ApiError;
  }
  const message =
    err instanceof Error && err.message ? err.message : 'خطایی رخ داده است';
  return { status: 0, message };
}

export type ProfileScreenProps = {
  navigation?: any;
};

export function ProfileScreen({ navigation }: ProfileScreenProps): React.ReactElement {
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [balance, setBalance] = useState<number | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<ApiError | null>(null);

  const [avatarDraft, setAvatarDraft] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<ApiError | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const [loggingOut, setLoggingOut] = useState<boolean>(false);

  // Fade-in animation
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setLoadError(null);
    try {
      const me = await authApi.me();
      setUser(me);
      setAvatarDraft(me.avatar ?? '');
    } catch (err) {
      setLoadError(toApiError(err));
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
      return;
    }

    try {
      const tb = await usersApi.tokenBalance();
      setBalance(tb.balance);
    } catch {
      // Balance is secondary
    } finally {
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!loading && !loadError) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }).start();
    }
  }, [loading, loadError]);

  const handleSave = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);

    const nextAvatar = avatarDraft.trim();
    const patch = { avatar: nextAvatar.length > 0 ? nextAvatar : null };

    try {
      const updated = await usersApi.updateMe(patch);
      setUser(updated);
      setAvatarDraft(updated.avatar ?? '');
      setSaveMessage('پروفایل با موفقیت بروزرسانی شد.');
    } catch (err) {
      setSaveError(toApiError(err));
    } finally {
      setSaving(false);
    }
  }, [avatarDraft, saving]);

  const handleLogout = useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await authApi.logout();
    } catch {
      // Force logout locally anyway
    } finally {
      await useAuthStore.getState().clearSession();
      setLoggingOut(false);
    }
  }, [loggingOut]);

  const menuItems = [
    {
      icon: 'heart' as const,
      iconColor: '#FF3B5C',
      label: 'علاقه‌مندی‌ها',
      route: 'Favorites',
      testID: 'profile-favorites-button',
    },
    {
      icon: 'bookmark' as const,
      iconColor: theme.colors.accent,
      label: 'لیست خرید',
      route: 'Wishlist',
      testID: 'profile-wishlist-button',
    },
    {
      icon: 'time' as const,
      iconColor: theme.colors.primary,
      label: 'تاریخچه تماشا',
      route: 'History',
      testID: 'profile-history-button',
    },
  ];

  return (
    <StateView loading={loading} error={loadError} onRetry={load}>
      <Animated.View style={[styles.flex1, { opacity: fadeAnim }]}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
          testID="profile-screen"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={theme.colors.primary}
            />
          }
        >
          {/* ─── Profile Header ─── */}
          <View style={styles.headerSection}>
            <View style={[
              styles.avatarRing,
              user?.isSubscribed && styles.avatarRingSubscribed,
            ]}>
              <View style={styles.avatarCircle}>
                <Ionicons name="person" size={38} color={theme.colors.textMuted} />
              </View>
            </View>

            <Text style={styles.phoneText} testID="profile-phone">
              {user?.phoneNumber ?? '—'}
            </Text>

            <View style={styles.statusRow}>
              {user?.isSubscribed ? (
                <View style={styles.statusBadgePremium}>
                  <Ionicons name="diamond" size={12} color="#FFD700" />
                  <Text style={styles.statusBadgePremiumText}>کاربر ویژه</Text>
                </View>
              ) : (
                <View style={styles.statusBadgeRegular}>
                  <Text style={styles.statusBadgeRegularText}>کاربر عادی</Text>
                </View>
              )}
            </View>
          </View>

          {/* ─── Stats Row (Instagram-style) ─── */}
          <View style={styles.statsRow}>
            <TouchableOpacity
              style={styles.statItem}
              activeOpacity={0.6}
              onPress={() => navigation?.navigate('Favorites')}
            >
              <Ionicons name="heart" size={22} color="#FF3B5C" />
              <Text style={styles.statLabel}>علاقه‌مندی‌ها</Text>
            </TouchableOpacity>

            <View style={styles.statDivider} />

            <TouchableOpacity
              style={styles.statItem}
              activeOpacity={0.6}
              onPress={() => navigation?.navigate('Wishlist')}
            >
              <Ionicons name="bookmark" size={22} color={theme.colors.accent} />
              <Text style={styles.statLabel}>لیست خرید</Text>
            </TouchableOpacity>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Text style={styles.statCount}>
                {balance != null ? String(balance) : '۰'}
              </Text>
              <Text style={styles.statLabel}>🪙 سکه</Text>
            </View>
          </View>

          {/* ─── Activities Menu ─── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>فعالیت‌ها</Text>
          </View>
          <View style={styles.menuGroup}>
            {menuItems.map((item, idx) => (
              <TouchableOpacity
                key={item.route}
                style={[
                  styles.menuRow,
                  idx === menuItems.length - 1 && styles.menuRowLast,
                ]}
                activeOpacity={0.6}
                onPress={() => navigation?.navigate(item.route)}
                testID={item.testID}
                accessibilityRole="button"
                accessibilityLabel={item.label}
              >
                <Ionicons
                  name="chevron-back"
                  size={18}
                  color={theme.colors.textMuted}
                />
                <View style={styles.menuRowContent}>
                  <Text style={styles.menuRowLabel}>{item.label}</Text>
                  <View style={[styles.menuIconCircle, { backgroundColor: `${item.iconColor}15` }]}>
                    <Ionicons name={item.icon} size={18} color={item.iconColor} />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* ─── Account Settings ─── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>حساب کاربری</Text>
          </View>
          <View style={styles.menuGroup}>
            {/* Role Info */}
            <View style={styles.infoRow}>
              <Text style={styles.infoValue} testID="profile-role">
                {user?.role === 'user' ? 'کاربر عادی' : user?.role || '—'}
              </Text>
              <Text style={styles.infoLabel}>نقش کاربری</Text>
            </View>

            {/* Avatar URL Input */}
            <View style={styles.avatarInputSection}>
              <Text style={styles.avatarInputLabel}>آدرس تصویر آواتار</Text>
              <Input
                value={avatarDraft}
                onChangeText={setAvatarDraft}
                placeholder="https://..."
                autoComplete="off"
                editable={!saving}
                textAlign="left"
                testID="profile-avatar-input"
              />

              {saveError ? (
                <View style={styles.messageRow}>
                  <Ionicons name="alert-circle" size={16} color={theme.colors.error} />
                  <Text style={styles.errorText} testID="profile-save-error">
                    {getErrorMessage(saveError)}
                  </Text>
                </View>
              ) : null}

              {saveMessage ? (
                <View style={styles.messageRow}>
                  <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
                  <Text style={styles.successText} testID="profile-save-success">
                    {saveMessage}
                  </Text>
                </View>
              ) : null}

              <Button
                title="ذخیره تغییرات"
                onPress={handleSave}
                loading={saving}
                variant="accent"
                style={styles.saveBtn}
                testID="profile-save"
              />
            </View>
          </View>

          {/* ─── Logout ─── */}
          <View style={styles.logoutSection}>
            <TouchableOpacity
              style={styles.logoutRow}
              activeOpacity={0.6}
              onPress={handleLogout}
              disabled={loggingOut}
              testID="profile-logout"
              accessibilityRole="button"
              accessibilityLabel="خروج از حساب کاربری"
            >
              <Text style={styles.logoutText}>
                {loggingOut ? 'در حال خروج...' : 'خروج از حساب کاربری'}
              </Text>
              <Ionicons name="log-out-outline" size={20} color={theme.colors.error} />
            </TouchableOpacity>
          </View>

          {/* Bottom spacer */}
          <View style={{ height: 40 }} />
        </ScrollView>
      </Animated.View>
    </StateView>
  );
}

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },

  /* ── Header ── */
  headerSection: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
  },
  avatarRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  avatarRingSubscribed: {
    borderColor: theme.colors.primary,
  },
  avatarCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneText: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
    letterSpacing: 0.5,
  },
  statusRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  statusBadgePremium: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.12)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radius.round,
  },
  statusBadgePremiumText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.semibold,
    color: '#FFD700',
    marginLeft: 6,
  },
  statusBadgeRegular: {
    backgroundColor: theme.colors.surfaceElevated,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radius.round,
  },
  statusBadgeRegularText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
  },

  /* ── Stats Row (Instagram-style) ── */
  statsRow: {
    flexDirection: 'row-reverse',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  statCount: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.primary,
  },
  statLabel: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: theme.colors.border,
  },

  /* ── Section Headers ── */
  sectionHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
  },
  sectionTitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.textSecondary,
    textAlign: 'right',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },

  /* ── Menu Groups (iOS Settings style) ── */
  menuGroup: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  menuRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.md + 2,
    paddingHorizontal: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  menuRowLast: {
    borderBottomWidth: 0,
  },
  menuRowContent: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flex: 1,
  },
  menuIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: theme.spacing.md,
  },
  menuRowLabel: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },

  /* ── Account Info ── */
  infoRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md + 2,
    paddingHorizontal: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  infoLabel: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textPrimary,
    fontWeight: theme.typography.weights.medium,
  },
  infoValue: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.regular,
  },
  avatarInputSection: {
    padding: theme.spacing.lg,
  },
  avatarInputLabel: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.medium,
    textAlign: 'right',
    marginBottom: theme.spacing.sm,
  },
  messageRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    gap: 6,
  },
  errorText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.error,
    textAlign: 'right',
    flex: 1,
  },
  successText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.success,
    textAlign: 'right',
    flex: 1,
  },
  saveBtn: {
    marginTop: theme.spacing.md,
  },

  /* ── Logout ── */
  logoutSection: {
    marginBottom: theme.spacing.lg,
  },
  logoutRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 75, 75, 0.08)',
    borderRadius: theme.radius.lg,
    paddingVertical: theme.spacing.md + 2,
    paddingHorizontal: theme.spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 75, 75, 0.2)',
    gap: 8,
  },
  logoutText: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.error,
  },
});

export default ProfileScreen;
