import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors, spacing, borderRadius, typography, shadows, difficultyColors } from '../theme';
import CompletionMark from './CompletionMark';

interface PracticeProblemRowProps {
  number: number;
  title: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  /** Needs a subscription this account does not have: shows a lock instead of the chevron. */
  locked: boolean;
  complete: boolean;
  /** Lines the title may use before it is cut off. The Practice list keeps 1. */
  titleLines?: number;
  onToggleComplete: () => void;
  onPress: () => void;
}

/**
 * A practice problem as a row: number circle with its done mark, title and
 * topic, difficulty pill, and a lip in the difficulty colour. Used by the
 * Practice list and wherever else a problem is linked, so it always looks
 * the same.
 */
export default function PracticeProblemRow({
  number,
  title,
  topic,
  difficulty,
  locked,
  complete,
  onToggleComplete,
  onPress,
  titleLines = 1,
}: PracticeProblemRowProps) {
  const diff = difficultyColors[difficulty];
  return (
    <TouchableOpacity
      style={[styles.problemRow, { borderBottomColor: diff }]}
      activeOpacity={0.7}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${number}. ${title}, ${difficulty}${complete ? ', done' : ''}${locked ? ', needs Pro' : ''}`}
      accessibilityActions={[{ name: 'toggle', label: complete ? 'Mark not done' : 'Mark done' }]}
      onAccessibilityAction={(e) => { if (e.nativeEvent.actionName === 'toggle') onToggleComplete(); }}
    >
      <CompletionMark complete={complete} onToggle={onToggleComplete}>
        <View style={styles.numberWrap}>
          <Text style={styles.numberText}>{String(number).padStart(2, '0')}</Text>
        </View>
      </CompletionMark>
      <View style={styles.titleCol}>
        <Text style={styles.problemTitle} numberOfLines={titleLines}>
          {title}
        </Text>
        <Text style={styles.problemTopic}>{topic}</Text>
      </View>
      <View style={[styles.diffBadge, { backgroundColor: `${diff}22` }]}>
        <Text style={[styles.diffBadgeText, { color: diff }]}>{difficulty}</Text>
      </View>
      {locked ? (
        <Ionicons name="lock-closed" size={16} color={colors.inkLighter} />
      ) : (
        <Ionicons name="chevron-forward" size={18} color={colors.inkLighter} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  problemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderBottomWidth: 4,
    borderBottomColor: colors.borderDark,
    ...shadows.sm,
  },
  numberWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { ...typography.labelMedium, color: colors.inkLight },
  titleCol: { flex: 1 },
  problemTitle: { ...typography.labelLarge, color: colors.ink },
  problemTopic: { ...typography.labelSmall, color: colors.inkLight, marginTop: 1 },
  diffBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  diffBadgeText: { ...typography.labelSmall, fontWeight: '700' },
});
