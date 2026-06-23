import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import theme from '../theme/theme';

export type BadgeProps = {
  label: string;
  color?: string;
  textColor?: string;
};

export function Badge({ label, color, textColor }: BadgeProps): React.ReactElement {
  // Configured with soft gray background and dark text for readability,
  // or a premium soft tinted background if a custom color is provided.
  const isHex = color?.startsWith('#');
  const bg = isHex ? `${color}1A` : (color || '#EAEAEF'); // 10% opacity for hex color
  const tc = textColor || (isHex ? color : (color ? '#FFFFFF' : theme.colors.textPrimary));
  const bc = isHex ? `${color}33` : (color ? 'transparent' : '#D2D2D9'); // 20% opacity for hex border

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: bc }]} testID="badge-container">
      <Text style={[styles.text, { color: tc }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginRight: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
    borderWidth: 1,
  },
  text: {
    fontSize: 11,
    fontWeight: theme.typography.weights.bold,
  },
});

export default Badge;

