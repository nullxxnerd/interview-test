import React, { useCallback, useEffect, useState } from 'react';
import {
  Animated,
  Image,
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
  const [showAvatarEdit, setShowAvatarEdit] = useState<boolean>(false);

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
            <View style={styles.avatarContainer}>
              <View style={[
                styles.avatarRing,
                user?.isSubscribed && styles.avatarRingSubscribed,
              ]}>
                <View style={styles.avatarCircle}>
                  {user?.avatar ? (
                    <Image
                      source={{ uri: user.avatar }}
                      style={styles.avatarImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <Ionicons name="person" size={38} color={theme.colors.textMuted} />
                  )}
                </View>
              </View>
              
              {/* Edit Icon Overlay */}
              <TouchableOpacity
                style={styles.avatarEditBadge}
                activeOpacity={0.8}
                onPress={() => setShowAvatarEdit(prev => !prev)}
                accessibilityLabel="ویرایش تصویر آواتار"
                accessibilityRole="button"
              >
                <Ionicons name="camera" size={16} color="#FFFFFF" />
              </TouchableOpacity>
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

          {/* ─── Wallet Balance Card ─── */}
          <View style={styles.walletCard}>
            <View style={styles.walletHeader}>
              <View style={styles.walletIconContainer}>
                <Text style={styles.walletIcon}>🪙</Text>
              </View>
              <View style={styles.walletInfo}>
                <Text style={styles.walletLabel}>موجودی سکه‌های شما</Text>
                <Text style={styles.walletBalanceText}>
                  {balance != null ? String(balance) : '۰'} <Text style={styles.walletCoinText}>سکه</Text>
                </Text>
              </View>
            </View>
            <View style={styles.walletBadge}>
              <Text style={styles.walletBadgeText}>قابل استفاده برای خرید محتوا</Text>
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
                  size={16}
                  color={theme.colors.textMuted}
                />
                <View style={styles.menuRowContent}>
                  <Text style={styles.menuRowLabel}>{item.label}</Text>
                  <View style={[styles.menuIconCircle, { backgroundColor: `${item.iconColor}12` }]}>
                    <Ionicons name={item.icon} size={18} color={item.iconColor} />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* ─── Account Settings ─── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>تنظیمات حساب</Text>
          </View>
          <View style={styles.menuGroup}>
            {/* Role Info */}
            <View style={styles.infoRow}>
              <Text style={styles.infoValue} testID="profile-role">
                {user?.role === 'user' ? 'کاربر عادی' : user?.role || '—'}
              </Text>
              <Text style={styles.infoLabel}>نقش کاربری</Text>
            </View>

            {/* Toggle Avatar Edit Row */}
            <TouchableOpacity
              style={[styles.menuRow, styles.menuRowLast]}
              activeOpacity={0.6}
              onPress={() => setShowAvatarEdit(prev => !prev)}
            >
              <Ionicons
                name={showAvatarEdit ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={theme.colors.textMuted}
              />
              <View style={styles.menuRowContent}>
                <Text style={styles.menuRowLabel}>تغییر تصویر پروفایل</Text>
                <View style={[styles.menuIconCircle, { backgroundColor: `${theme.colors.accent}12` }]}>
                  <Ionicons name="camera-outline" size={18} color={theme.colors.accent} />
                </View>
              </View>
            </TouchableOpacity>
          </View>

          {/* ─── Collapsible Avatar Editor ─── */}
          {showAvatarEdit && (
            <View style={styles.avatarEditContainer}>
              <View style={styles.avatarEditHeader}>
                <Ionicons name="link-outline" size={18} color={theme.colors.textSecondary} />
                <Text style={styles.avatarEditTitle}>تغییر تصویر پروفایل</Text>
              </View>
              
              <Text style={styles.avatarInputLabel}>آدرس اینترنتی تصویر جدید خود را وارد کنید:</Text>
              
              <Input
                value={avatarDraft}
                onChangeText={setAvatarDraft}
                placeholder="https://example.com/avatar.jpg"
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

              <View style={styles.avatarEditActions}>
                <Button
                  title="انصراف"
                  onPress={() => setShowAvatarEdit(false)}
                  variant="secondary"
                  style={styles.cancelBtn}
                  disabled={saving}
                />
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
          )}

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
  avatarContainer: {
    position: 'relative',
    marginBottom: theme.spacing.md,
  },
  avatarRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 3,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  avatarRingSubscribed: {
    borderColor: theme.colors.warning, // Beautiful amber/gold border for premium members
  },
  avatarCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    backgroundColor: theme.colors.accent,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderBottomWidth: 3,
    borderBottomColor: theme.colors.accentDark,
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
    backgroundColor: 'rgba(255, 200, 0, 0.12)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radius.round,
    borderWidth: 1,
    borderColor: 'rgba(255, 200, 0, 0.25)',
  },
  statusBadgePremiumText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
    color: '#D4AF37', // Gold text
    marginLeft: 6,
  },
  statusBadgeRegular: {
    backgroundColor: theme.colors.surfaceElevated,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radius.round,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  statusBadgeRegularText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
  },

  /* ── Wallet Card ── */
  walletCard: {
    flexDirection: 'column',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderBottomWidth: 4,
    borderBottomColor: theme.colors.border,
  },
  walletHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  walletIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 200, 0, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletIcon: {
    fontSize: 22,
  },
  walletInfo: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  walletLabel: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    textAlign: 'right',
  },
  walletBalanceText: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    textAlign: 'right',
    marginTop: 2,
  },
  walletCoinText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.primary,
  },
  walletBadge: {
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    alignItems: 'center',
  },
  walletBadgeText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textMuted,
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
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textSecondary,
    textAlign: 'right',
    letterSpacing: 0.5,
  },

  /* ── Menu Groups ── */
  menuGroup: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderBottomWidth: 4,
    borderBottomColor: theme.colors.border,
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
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: theme.spacing.md,
  },
  menuRowLabel: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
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
    fontWeight: theme.typography.weights.semibold,
  },
  infoValue: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.medium,
  },

  /* ── Collapsible Avatar Editor ── */
  avatarEditContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderBottomWidth: 4,
    borderBottomColor: theme.colors.border,
  },
  avatarEditHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    gap: 8,
  },
  avatarEditTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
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
  avatarEditActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  cancelBtn: {
    flex: 1,
  },
  saveBtn: {
    flex: 2,
  },

  /* ── Logout ── */
  logoutSection: {
    marginBottom: theme.spacing.lg,
  },
  logoutRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderWidth: 1,
    borderColor: '#FFD8D8',
    borderBottomWidth: 4,
    borderBottomColor: '#FFB8B8',
    gap: 8,
  },
  logoutText: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.error,
  },
});

export default ProfileScreen;
