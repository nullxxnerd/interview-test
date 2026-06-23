import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import theme from '../theme/theme';

export type BadgeProps = {
  label: string;
  color?: string;
  textColor?: string;
};

export function Badge({ label }: BadgeProps): React.ReactElement {
  // Configured with soft gray background and dark text for readability,
  // matching "badges should have gray background and darktext"
  const bg = '#EAEAEF'; // Soft premium gray
  const tc = theme.colors.textPrimary; // Near-black dark text

  return (
    <View style={[styles.badge, { backgroundColor: bg }]} testID="badge-container">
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
    borderColor: '#D2D2D9',
  },
  text: {
    fontSize: 11,
    fontWeight: theme.typography.weights.bold,
  },
});

export default Badge;
