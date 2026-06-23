import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  type ViewStyle,
} from 'react-native';
import theme from '../theme/theme';

export type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'accent';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  testID?: string;
  accessibilityLabel?: string;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  testID,
  accessibilityLabel,
}: ButtonProps): React.ReactElement {
  const isButtonDisabled = disabled || loading;

  const getButtonStyle = () => {
    switch (variant) {
      case 'primary':
        return [styles.primaryButton, isButtonDisabled && styles.buttonDisabled];
      case 'secondary':
        return [styles.secondaryButton, isButtonDisabled && styles.buttonDisabled];
      case 'danger':
        return [styles.dangerButton, isButtonDisabled && styles.buttonDisabled];
      case 'accent':
        return [styles.accentButton, isButtonDisabled && styles.buttonDisabled];
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      disabled={isButtonDisabled}
      style={[styles.button, ...getButtonStyle(), style]}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isButtonDisabled }}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? theme.colors.textPrimary : '#FFFFFF'} />
      ) : (
        <Text style={[styles.text, variant === 'secondary' && styles.textSecondary]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xl,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderBottomWidth: 4, // Duolingo-style pushable bottom shadow
    borderWidth: 1,
    borderColor: 'transparent',
  },
  primaryButton: {
    backgroundColor: theme.colors.primary,
    borderBottomColor: theme.colors.primaryDark,
  },
  secondaryButton: {
    backgroundColor: theme.colors.surfaceElevated,
    borderBottomColor: theme.colors.border,
    borderColor: theme.colors.border,
  },
  dangerButton: {
    backgroundColor: theme.colors.error,
    borderBottomColor: theme.colors.errorDark,
  },
  accentButton: {
    backgroundColor: theme.colors.accent,
    borderBottomColor: theme.colors.accentDark,
  },
  buttonDisabled: {
    opacity: 0.5,
    borderBottomWidth: 0,
  },
  text: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: '#FFFFFF',
  },
  textSecondary: {
    color: theme.colors.textPrimary,
  },
});

export default Button;
