import React, { useCallback, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { sendOtp } from '@/api/auth.api';
import type { ApiError } from '@/api/types';
import { isValidIranPhone, normalizeIranPhone } from '@/utils/phone';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';

export type AuthStackParamList = {
  Welcome: undefined;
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
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <View style={styles.logoSection}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>

        {/* Title */}
        <Text style={styles.title}>ورود / ثبت‌نام</Text>

        {/* Phone Input */}
        <View style={styles.inputWrapper}>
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
        </View>

        {/* Primary CTA */}
        <Button
          title="ادامه"
          onPress={handleSubmit}
          loading={submitting}
          style={styles.continueButton}
          testID="phone-submit"
        />

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>یا</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Google Sign-In (test) */}
        <TouchableOpacity
          style={styles.googleButton}
          activeOpacity={0.8}
          onPress={() => console.log('Google sign-in tapped')}
          testID="phone-google"
        >
          <Text style={styles.googleIcon}>G</Text>
          <Text style={styles.googleButtonText}>ورود با گوگل</Text>
        </TouchableOpacity>

        {/* Back to Welcome */}
        <Button
          title="بازگشت به خانه"
          onPress={() => navigation.navigate('Welcome')}
          variant="secondary"
          style={styles.secondaryButton}
          testID="phone-back"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 32,
  },

  /* Logo */
  logoSection: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoImage: {
    width: 120,
    height: 120,
  },

  /* Title */
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111111',
    textAlign: 'center',
    marginBottom: 28,
  },

  /* Input */
  inputWrapper: {
    marginBottom: 12,
  },

  /* Primary button — orange theme */
  continueButton: {
    backgroundColor: '#FF7A00',
    borderRadius: 12,
    borderBottomWidth: 0,
    borderWidth: 0,
    height: 52,
    marginTop: 4,
  },

  /* Divider */
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E5EA',
  },
  dividerText: {
    fontSize: 14,
    color: '#8E8E93',
    fontWeight: '500',
  },

  /* Google button */
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E5EA',
    backgroundColor: '#FFFFFF',
    marginBottom: 12,
    gap: 10,
  },
  googleIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4285F4',
  },
  googleButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111111',
  },

  /* Secondary outline button */
  secondaryButton: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderBottomWidth: 1.5,
    height: 52,
  },
});

export default PhoneScreen;
