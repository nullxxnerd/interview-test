import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import * as authApi from '../../api/auth.api';
import * as usersApi from '../../api/users.api';
import { useAuthStore } from '../../store/authStore';
import { StateView, getErrorMessage } from '../../components/StateView';
import type { ApiError, AuthUser } from '../../api/types';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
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
  navigation?: unknown;
};

export function ProfileScreen(): React.ReactElement {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [balance, setBalance] = useState<number | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<ApiError | null>(null);

  const [avatarDraft, setAvatarDraft] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<ApiError | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const [loggingOut, setLoggingOut] = useState<boolean>(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const me = await authApi.me();
      setUser(me);
      setAvatarDraft(me.avatar ?? '');
    } catch (err) {
      setLoadError(toApiError(err));
      setLoading(false);
      return;
    }

    try {
      const tb = await usersApi.tokenBalance();
      setBalance(tb.balance);
    } catch {
      // Balance is secondary
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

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

  return (
    <StateView loading={loading} error={loadError} onRetry={load}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        testID="profile-screen"
      >
        {/* Profile Card Header */}
        <View style={styles.profileHeaderCard}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={40} color={theme.colors.textSecondary} />
          </View>
          <Text style={styles.phoneText} testID="profile-phone">
            {user?.phoneNumber ?? '—'}
          </Text>

          {/* User status badges */}
          <View style={styles.badgesRow}>
            {user?.isSubscribed ? (
              <Badge label="کاربر ویژه" color={theme.colors.success} />
            ) : (
              <Badge label="کاربر عادی" color={theme.colors.border} />
            )}
            <View style={styles.tokenChip}>
              <Text style={styles.tokenText}>
                🪙 {balance != null ? String(balance) : '۰'} سکه
              </Text>
            </View>
          </View>
        </View>

        {/* Form Fields */}
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>اطلاعات کاربری</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>نقش کاربری</Text>
            <Text style={styles.infoValue} testID="profile-role">
              {user?.role === 'user' ? 'کاربر عادی' : user?.role || '—'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>آدرس تصویر آواتار</Text>
          </View>

          <Input
            value={avatarDraft}
            onChangeText={setAvatarDraft}
            placeholder="https://..."
            autoComplete="off"
            editable={!saving}
            textAlign="left" // Keep URL input left-aligned
            testID="profile-avatar-input"
          />

          {saveError ? (
            <Text style={styles.errorText} testID="profile-save-error">
              {getErrorMessage(saveError)}
            </Text>
          ) : null}

          {saveMessage ? (
            <Text style={styles.successText} testID="profile-save-success">
              {saveMessage}
            </Text>
          ) : null}

          <Button
            title="ذخیره اطلاعات"
            onPress={handleSave}
            loading={saving}
            variant="accent"
            style={styles.actionBtn}
            testID="profile-save"
          />

          <Button
            title="خروج از حساب کاربری"
            onPress={handleLogout}
            loading={loggingOut}
            variant="danger"
            style={styles.logoutBtn}
            testID="profile-logout"
          />
        </View>
      </ScrollView>
    </StateView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.lg,
  },
  profileHeaderCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.xl,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  phoneText: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  badgesRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  tokenChip: {
    backgroundColor: 'rgba(255, 122, 0, 0.15)',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.sm,
    marginLeft: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  tokenText: {
    color: theme.colors.primary,
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
  },
  infoSection: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  sectionTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.primary,
    marginBottom: theme.spacing.lg,
    textAlign: 'right', // RTL
  },
  infoRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  infoLabel: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.medium,
  },
  infoValue: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textPrimary,
    fontWeight: theme.typography.weights.bold,
  },
  errorText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.error,
    marginBottom: theme.spacing.md,
    textAlign: 'right',
  },
  successText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.success,
    marginBottom: theme.spacing.md,
    textAlign: 'right',
  },
  actionBtn: {
    marginTop: theme.spacing.md,
  },
  logoutBtn: {
    marginTop: theme.spacing.md,
  },
});

export default ProfileScreen;
