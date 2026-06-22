import React, { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { sendOtp } from '@/api/auth.api';
import type { ApiError } from '@/api/types';
import { isValidIranPhone, normalizeIranPhone } from '@/utils/phone';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import theme from '@/theme/theme';

export type AuthStackParamList = {
  Phone: undefined;
  Otp: { phoneNumber: string };
};

export const PHONE_VALIDATION_MESSAGE = 'لطفاً یک شماره موبایل معتبر وارد کنید (مثال: 09123456789)';

export type PhoneScreenProps = {
  navigation: any;
};

export function PhoneScreen({ navigation }: PhoneScreenProps): React.ReactElement {
  const [phone, setPhone] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = useCallback(async () => {
    if (submitting) {
      return;
    }

    setSubmitError(null);

    const normalized = normalizeIranPhone(phone) ?? phone.trim();
    if (!isValidIranPhone(normalized)) {
      setValidationError(PHONE_VALIDATION_MESSAGE);
      return;
    }

    setValidationError(null);
    setSubmitting(true);
    try {
      await sendOtp(normalized);
      navigation.navigate('Otp', { phoneNumber: normalized });
    } catch (err) {
      const apiError = err as ApiError;
      setSubmitError(
        typeof apiError?.message === 'string' && apiError.message.trim().length > 0
          ? apiError.message
          : 'خطا در ارسال کد تایید. لطفاً دوباره تلاش کنید.'
      );
    } finally {
      setSubmitting(false);
    }
  }, [navigation, phone, submitting]);

  const handleChange = useCallback((next: string) => {
    setPhone(next);
    setValidationError(null);
    setSubmitError(null);
  }, []);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandContainer}>
          {/* Visual Logo representation */}
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>🎲</Text>
          </View>
          <Text style={styles.logoName}>جَم‌جویز</Text>
          <Text style={styles.logoTagline}>آموزش بازی‌های سنتی و محلی ایرانی</Text>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.title}>ورود / ثبت‌نام</Text>
          <Text style={styles.subtitle}>
            شماره موبایل خود را وارد کنید تا کد تایید برای شما ارسال شود.
          </Text>

          <Input
            value={phone}
            onChangeText={handleChange}
            placeholder="09123456789"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            editable={!submitting}
            maxLength={15}
            onSubmitEditing={handleSubmit}
            returnKeyType="send"
            error={validationError || submitError}
            textAlign="center"
            label="شماره موبایل"
            testID="phone-input"
          />

          <Button
            title="ارسال کد تایید"
            onPress={handleSubmit}
            loading={submitting}
            style={styles.submitButton}
            testID="phone-submit"
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: theme.spacing.xl,
    justifyContent: 'center',
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: theme.spacing.xxl,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: theme.colors.primary,
    ...theme.shadows.glow,
    marginBottom: theme.spacing.md,
  },
  logoText: {
    fontSize: theme.typography.sizes.display,
  },
  logoName: {
    fontSize: theme.typography.sizes.xxl,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.primary,
    letterSpacing: 1,
  },
  logoTagline: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
    fontWeight: theme.typography.weights.medium,
  },
  formContainer: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.xl,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  title: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xs,
    textAlign: 'right', // RTL
  },
  subtitle: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xl,
    textAlign: 'right', // RTL
    lineHeight: 20,
  },
  submitButton: {
    marginTop: theme.spacing.md,
  },
});

export default PhoneScreen;
