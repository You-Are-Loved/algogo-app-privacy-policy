import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { colors, spacing, typography } from '../../theme';

interface BulletRowProps {
  /** Dot colour: the topic colour, or a caution colour for warnings. */
  color: string;
  /** A string, or a Text-like node styled with `bulletTextStyle`. */
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Text style for whatever sits beside the dot; exported for rich-text children. */
export const bulletTextStyle = {
  ...typography.bodyMedium,
  color: colors.ink,
  flex: 1,
  lineHeight: 22,
} as const;

/** One list row: a small coloured dot and a line of body text (the Learn tab's bullet). */
export default function BulletRow({ color, children, style }: BulletRowProps) {
  return (
    <View style={[styles.row, style]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      {typeof children === 'string' ? <Text style={bulletTextStyle}>{children}</Text> : children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    paddingLeft: spacing.xs,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
    marginRight: spacing.md,
  },
});
