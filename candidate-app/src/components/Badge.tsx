import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import theme from '../theme/theme';

export type BadgeProps = {
  label: string;
  color?: string;
  textColor?: string;
};

export function Badge({ label, color, textColor }: BadgeProps): React.ReactElement {
  // Use a default accent or secondary color if none is supplied.
  const bg = color || theme.colors.surfaceElevated;
  const tc = textColor || theme.colors.textPrimary;

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color: tc }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.sm,
    alignSelf: 'flex-start',
    marginRight: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  text: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.semibold,
  },
});

export default Badge;
