import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import theme from '../theme/theme';

export type InputProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string | null;
  label?: string;
  keyboardType?: 'default' | 'number-pad' | 'decimal-pad' | 'numeric' | 'email-address' | 'phone-pad';
  autoComplete?: any;
  textContentType?: any;
  editable?: boolean;
  maxLength?: number;
  onSubmitEditing?: () => void;
  returnKeyType?: 'done' | 'go' | 'next' | 'search' | 'send';
  textAlign?: 'left' | 'center' | 'right';
  style?: ViewStyle;
  inputStyle?: TextStyle;
  testID?: string;
  accessibilityLabel?: string;
  letterSpacing?: number;
};

export function Input({
  value,
  onChangeText,
  placeholder,
  error,
  label,
  keyboardType = 'default',
  autoComplete,
  textContentType,
  editable = true,
  maxLength,
  onSubmitEditing,
  returnKeyType,
  textAlign = 'right', // Default to right-align for Persian
  style,
  inputStyle,
  testID,
  accessibilityLabel,
  letterSpacing,
}: InputProps): React.ReactElement {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.container, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        keyboardType={keyboardType}
        autoComplete={autoComplete}
        textContentType={textContentType}
        editable={editable}
        maxLength={maxLength}
        onSubmitEditing={onSubmitEditing}
        returnKeyType={returnKeyType}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        style={[
          styles.input,
          { textAlign, letterSpacing },
          isFocused && styles.inputFocused,
          error ? styles.inputError : null,
          !editable && styles.inputDisabled,
          inputStyle,
        ]}
        testID={testID}
        accessibilityLabel={accessibilityLabel || label || placeholder}
      />
      {error ? (
        <Text style={styles.errorText} testID={testID ? `${testID}-error` : undefined}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.md,
    width: '100%',
  },
  label: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    marginBottom: theme.spacing.xs,
    textAlign: 'right', // RTL
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.sizes.md,
    color: theme.colors.textPrimary,
  },
  inputFocused: {
    borderColor: theme.colors.borderFocused,
  },
  inputError: {
    borderColor: theme.colors.error,
  },
  inputDisabled: {
    opacity: 0.5,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: theme.typography.sizes.xs,
    marginTop: theme.spacing.xs,
    textAlign: 'right',
  },
});

export default Input;
