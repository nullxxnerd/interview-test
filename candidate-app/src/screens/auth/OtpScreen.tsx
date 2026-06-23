import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { verifyOtp, sendOtp } from '@/api/auth.api';
import type { ApiError } from '@/api/types';
import { OTP_LENGTH } from '@/config';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/Button';
import { toEnglishDigits } from '@/utils/phone';
import theme from '@/theme/theme';

export type OtpScreenProps = {
  navigation: any;
  route: { params?: { phoneNumber?: string } };
};

export function OtpScreen({ route, navigation }: OtpScreenProps): React.ReactElement {
  const phoneNumber = route?.params?.phoneNumber ?? '';
  const setSession = useAuthStore((s) => s.setSession);

  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // Countdown timer for resending OTP (60 seconds)
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [resending, setResending] = useState(false);

  // Attempt tracker
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const maxAttempts = 3;

  const textInputRef = useRef<TextInput>(null);
  const insets = useSafeAreaInsets();

  // Decrement countdown
  useEffect(() => {
    if (countdown <= 0) {
      setCanResend(true);
      return;
    }
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const isComplete = useMemo(() => otp.length === OTP_LENGTH, [otp]);

  const handleChange = useCallback((next: string) => {
    const englishDigits = toEnglishDigits(next);
    const cleaned = englishDigits.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setOtp(cleaned);
    setError(null);
  }, []);

  const handleResend = useCallback(async () => {
    if (!canResend || resending) return;
    setResending(true);
    setError(null);
    try {
      await sendOtp(phoneNumber);
      setCountdown(60);
      setCanResend(false);
      setAttemptsUsed(0); // Reset attempts on code regeneration
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError.message || 'خطا در ارسال مجدد کد.');
    } finally {
      setResending(false);
    }
  }, [phoneNumber, canResend, resending]);

  const handleSubmit = useCallback(async () => {
    if (submitting) {
      return;
    }
    if (!isComplete) {
      setError(`لطفاً کد تایید ${OTP_LENGTH} رقمی را وارد کنید.`);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const result = await verifyOtp(phoneNumber, otp);
      await setSession({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: result.user,
      });
    } catch (err) {
      const apiError = err as ApiError;
      setAttemptsUsed((prev) => prev + 1);
      setError(
        typeof apiError?.message === 'string' && apiError.message.trim().length > 0
          ? apiError.message
          : 'کد واردشده نادرست یا منقضی است.'
      );
    } finally {
      setSubmitting(false);
    }
  }, [isComplete, otp, phoneNumber, setSession, submitting]);

  // Submit automatically when the last digit is filled
  useEffect(() => {
    if (otp.length === OTP_LENGTH) {
      void handleSubmit();
    }
  }, [otp, handleSubmit]);

  const focusInput = () => {
    textInputRef.current?.focus();
  };

  // Render the boxed inputs
  const renderBox = (index: number) => {
    const char = otp[index] || '';
    const isCurrent = isFocused && otp.length === index;
    const isFilled = otp.length > index;

    return (
      <View
        key={index}
        style={[
          styles.otpBox,
          isCurrent && styles.otpBoxFocused,
          isFilled && styles.otpBoxFilled,
          error ? styles.otpBoxError : null,
        ]}
      >
        <Text style={styles.otpBoxText}>{char}</Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      {/* Custom Persian RTL Header with standard height and proper top padding */}
      <View style={[styles.headerContainer, { height: 56 + insets.top, paddingTop: insets.top }]}>
        <TouchableOpacity
          style={styles.headerBackButton}
          onPress={() => navigation.goBack()}
          accessibilityLabel="بازگشت"
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-forward" size={24} color={theme.colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>تأیید شماره موبایل</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.formContainer}>
          {/* Top Verification Icon */}
          <View style={styles.iconContainer}>
            <Ionicons name="shield-checkmark" size={32} color={theme.colors.primary} />
          </View>

          <Text style={styles.title}>تایید کد ورود</Text>
          <Text style={styles.subtitle}>
            کد تایید {OTP_LENGTH} رقمی فرستاده‌شده به{' '}
            <Text style={styles.phoneNumberText}>{phoneNumber}</Text> را وارد کنید.
          </Text>

          {/* Boxed Inputs container */}
          <Pressable style={styles.otpInputContainer} onPress={focusInput}>
            {Array.from({ length: OTP_LENGTH }).map((_, i) => renderBox(i))}

            {/* Hidden input to receive focus - absolutely positioned over container to capture all presses */}
            <TextInput
              ref={textInputRef}
              value={otp}
              onChangeText={handleChange}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              keyboardType="number-pad"
              maxLength={OTP_LENGTH}
              style={styles.hiddenInput}
              testID="otp-input"
              autoFocus
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              caretHidden
            />
          </Pressable>

          {error ? (
            <Text style={styles.errorText} testID="otp-error">
              {error}
            </Text>
          ) : null}

          {attemptsUsed > 0 && attemptsUsed < maxAttempts ? (
            <Text style={styles.attemptText}>
              تعداد تلاش‌های ناموفق: {attemptsUsed} از {maxAttempts} تلاش مجاز
            </Text>
          ) : null}

          {/* Resend timer with icons */}
          <View style={styles.resendContainer}>
            {canResend ? (
              <TouchableOpacity
                onPress={handleResend}
                disabled={resending}
                style={styles.resendLinkContainer}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="refresh-outline"
                  size={16}
                  color={theme.colors.primary}
                  style={styles.inlineIconLeft}
                />
                <Text style={styles.resendLink}>
                  {resending ? 'در حال ارسال...' : 'ارسال مجدد کد تایید'}
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.countdownContainer}>
                <Ionicons
                  name="time-outline"
                  size={16}
                  color={theme.colors.textMuted}
                  style={styles.inlineIconLeft}
                />
                <Text style={styles.countdownText}>
                  {countdown} ثانیه تا امکان ارسال مجدد کد
                </Text>
              </View>
            )}
          </View>

          <Button
            title="تایید و ورود"
            onPress={handleSubmit}
            loading={submitting}
            disabled={!isComplete}
            style={styles.submitButton}
            testID="otp-submit"
          />

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <View style={styles.backButtonContent}>
              <Ionicons
                name="create-outline"
                size={16}
                color={theme.colors.textSecondary}
                style={styles.inlineIconLeft}
              />
              <Text style={styles.backButtonText}>تغییر شماره همراه</Text>
            </View>
          </TouchableOpacity>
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
  headerContainer: {
    flexDirection: 'row-reverse', // RTL header layout: items flow right-to-left
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 1,
      },
      android: {
        elevation: 1,
      },
      web: {
        borderBottomWidth: 1,
      },
    }),
  },
  headerTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
  headerBackButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerPlaceholder: {
    width: 40,
  },
  scrollContent: {
    flexGrow: 1,
    padding: theme.spacing.xl,
    justifyContent: 'center',
  },
  formContainer: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.xl,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03)',
      },
    }),
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFF0E0',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: theme.spacing.lg,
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
    lineHeight: 22,
  },
  phoneNumberText: {
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textPrimary,
    writingDirection: 'ltr', // numbers are read LTR
  },
  otpInputContainer: {
    flexDirection: 'row', // OTP digits flow Left-to-Right (LTR) for numbers
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
    width: '100%',
    position: 'relative',
  },
  otpBox: {
    width: 44,
    height: 52,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxFocused: {
    borderColor: theme.colors.primary,
  },
  otpBoxFilled: {
    borderColor: theme.colors.textSecondary,
  },
  otpBoxError: {
    borderColor: theme.colors.error,
  },
  otpBoxText: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.bold,
    textAlign: 'center',
  },
  hiddenInput: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.01,
    color: 'transparent',
    backgroundColor: 'transparent',
    fontSize: 1,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: theme.typography.sizes.sm,
    marginBottom: theme.spacing.md,
    textAlign: 'right',
  },
  attemptText: {
    color: theme.colors.warning,
    fontSize: theme.typography.sizes.xs,
    marginBottom: theme.spacing.md,
    textAlign: 'right',
  },
  resendContainer: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  resendLinkContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  countdownContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  inlineIconLeft: {
    marginLeft: theme.spacing.xs,
  },
  resendLink: {
    color: theme.colors.primary,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.semibold,
  },
  countdownText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.sizes.sm,
  },
  submitButton: {
    width: '100%',
  },
  backButton: {
    marginTop: theme.spacing.lg,
    alignItems: 'center',
  },
  backButtonContent: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  backButtonText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },
});

export default OtpScreen;

