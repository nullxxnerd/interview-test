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

import { verifyOtp, sendOtp } from '@/api/auth.api';
import type { ApiError } from '@/api/types';
import { OTP_LENGTH } from '@/config';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/Button';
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

  // Countdown timer for resending OTP (60 seconds)
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [resending, setResending] = useState(false);

  // Attempt tracker
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const maxAttempts = 3;

  const textInputRef = useRef<TextInput>(null);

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
    const cleaned = next.replace(/\D/g, '').slice(0, OTP_LENGTH);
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
    const isCurrent = otp.length === index;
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
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.formContainer}>
          <Text style={styles.title}>تایید کد ورود</Text>
          <Text style={styles.subtitle}>
            کد تایید {OTP_LENGTH} رقمی فرستاده‌شده به {phoneNumber} را وارد کنید.
          </Text>

          {/* Boxed Inputs container */}
          <Pressable style={styles.otpInputContainer} onPress={focusInput}>
            {Array.from({ length: OTP_LENGTH }).map((_, i) => renderBox(i))}
          </Pressable>

          {/* Hidden input to receive focus */}
          <TextInput
            ref={textInputRef}
            value={otp}
            onChangeText={handleChange}
            keyboardType="number-pad"
            maxLength={OTP_LENGTH}
            style={styles.hiddenInput}
            testID="otp-input"
            autoFocus
          />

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

          {/* Resend timer */}
          <View style={styles.resendContainer}>
            {canResend ? (
              <TouchableOpacity onPress={handleResend} disabled={resending}>
                <Text style={styles.resendLink}>
                  {resending ? 'در حال ارسال...' : 'ارسال مجدد کد تایید'}
                </Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.countdownText}>
                {countdown} ثانیه تا امکان ارسال مجدد کد
              </Text>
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
          >
            <Text style={styles.backButtonText}>تغییر شماره همراه</Text>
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
  otpInputContainer: {
    flexDirection: 'row-reverse', // Segmented boxes flow from right to left
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
    width: '100%',
  },
  otpBox: {
    width: 46,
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
  },
  hiddenInput: {
    position: 'absolute',
    width: 0,
    height: 0,
    opacity: 0,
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
  backButtonText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },
});

export default OtpScreen;
