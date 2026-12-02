// Building blocks for the pattern animations on the Visualize tab.
//
// The first 19 patterns keep their animations inside VisualizeTab.tsx. Newer
// patterns live one per file in this folder and share these pieces so they
// look and behave the same: a white card with a title, the animation, a
// reset + play row, and a one-line takeaway underneath.
//
// Animations are written as a list of frames computed up front by a pure
// function (see useStepper). Each frame is a snapshot of everything the view
// shows, so play, pause and reset can never leave the view half updated.

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  interpolateColor,
} from 'react-native-reanimated';

import { colors, spacing, borderRadius, typography } from '../../theme';

export type VizColors = { color: string; dark: string };
export interface VizProps {
  catColors: VizColors;
}

export const CELL_SIZE = 44;
export const CELL_GAP = 6;
/**
 * Width available to an animation on the smallest supported phone (iPhone SE,
 * 375 pt): screen minus the tab's side padding and the card's padding/border.
 * Anything wider than this gets clipped, so size rows and diagrams to fit.
 */
export const VIZ_CONTENT_WIDTH = 290;

/**
 * Steps through `frameCount` frames while playing, one every `intervalMs`.
 * Stops on the last frame; pressing play there starts again from the top.
 */
export function useStepper(frameCount: number, intervalMs = 900) {
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const last = Math.max(0, frameCount - 1);

  useEffect(() => {
    if (!isPlaying) return;
    if (step >= last) {
      setIsPlaying(false);
      return;
    }
    const t = setTimeout(() => setStep((s) => Math.min(s + 1, last)), intervalMs);
    return () => clearTimeout(t);
  }, [isPlaying, step, last, intervalMs]);

  const toggle = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (step >= last) setStep(0);
    setIsPlaying(true);
  };
  const reset = () => {
    setIsPlaying(false);
    setStep(0);
  };

  return { step: Math.min(step, last), isPlaying, toggle, reset, done: step >= last };
}

/** One array slot: value, index underneath, optional pointer label above. */
export function ArrayCell({
  value,
  index,
  isHighlighted,
  highlightColor,
  isPointer,
  pointerLabel,
  size = CELL_SIZE,
  showIndex = true,
}: {
  value: number | string;
  index?: number;
  isHighlighted?: boolean;
  highlightColor?: string;
  isPointer?: boolean;
  pointerLabel?: string;
  /** Cell width and height; use a smaller size to fit more cells in a row. */
  size?: number;
  showIndex?: boolean;
}) {
  const scale = useSharedValue(1);
  const on = useSharedValue(isHighlighted ? 1 : 0);

  useEffect(() => {
    if (isHighlighted) {
      scale.value = withSequence(withTiming(1.1, { duration: 150 }), withSpring(1));
      on.value = withTiming(1, { duration: 200 });
    } else {
      on.value = withTiming(0, { duration: 200 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHighlighted]);

  const fill = highlightColor || colors.primary;
  const boxStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: interpolateColor(on.value, [0, 1], [colors.card, fill]),
  }));
  const textStyle = useAnimatedStyle(() => ({
    color: interpolateColor(on.value, [0, 1], [colors.ink, colors.white]),
  }));

  return (
    <View style={[styles.cellContainer, { marginHorizontal: CELL_GAP / 2 }]}>
      <View style={styles.pointerSlot}>
        {isPointer ? (
          <>
            <Text style={[styles.pointerLabel, { color: fill }]} numberOfLines={1}>
              {pointerLabel}
            </Text>
            <Ionicons name="caret-down" size={14} color={fill} />
          </>
        ) : null}
      </View>
      <Animated.View style={[styles.cell, { width: size, height: size }, boxStyle]}>
        <Animated.Text style={[styles.cellText, size < 40 && styles.cellTextSmall, textStyle]}>
          {value}
        </Animated.Text>
      </Animated.View>
      {showIndex && index !== undefined ? <Text style={styles.indexText}>{index}</Text> : null}
    </View>
  );
}

/** A small labelled value box, e.g. "best: 9". Use two or three in a row. */
export function StatBox({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <View style={[styles.statBox, { backgroundColor: `${color}15` }]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

/**
 * The card every animation sits in: title, subtitle, the animation itself,
 * a status line for the current frame, the reset/play row and the takeaway.
 */
export function VizFrame({
  title,
  subtitle,
  catColors,
  isPlaying,
  onToggle,
  onReset,
  status,
  explanation,
  children,
}: {
  title: string;
  subtitle: string;
  catColors: VizColors;
  isPlaying: boolean;
  onToggle: () => void;
  onReset: () => void;
  /** One short sentence describing what the current frame just did. */
  status?: string;
  /** The takeaway shown under the controls. */
  explanation: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.vizContainer}>
      <Text style={styles.vizTitle}>{title}</Text>
      <Text style={styles.vizSubtitle}>{subtitle}</Text>

      {children}

      {status ? (
        <View style={[styles.statusBox, { borderColor: `${catColors.color}40` }]}>
          <Text style={styles.statusText}>{status}</Text>
        </View>
      ) : null}

      <View style={styles.controls}>
        <TouchableOpacity
          style={styles.controlBtn}
          onPress={onReset}
          accessibilityRole="button"
          accessibilityLabel="Restart animation"
        >
          <Ionicons name="refresh" size={20} color={colors.ink} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.controlBtn, styles.playBtn, { backgroundColor: catColors.color }]}
          onPress={onToggle}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Pause animation' : 'Play animation'}
        >
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={20} color={colors.white} />
        </TouchableOpacity>
      </View>

      <View style={styles.explanation}>
        <Ionicons name="bulb-outline" size={18} color={catColors.color} />
        <Text style={styles.explanationText}>{explanation}</Text>
      </View>
    </View>
  );
}

export const vizStyles = StyleSheet.create({
  /** Centered row of ArrayCells. */
  arrayRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: spacing.lg,
  },
  /** Small caption above a row or box, e.g. "Stack". */
  label: {
    ...typography.labelSmall,
    color: colors.inkLight,
    marginBottom: spacing.xs,
  },
  /** Row of StatBoxes. */
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  /** Pill used for stack/queue/heap items. */
  chip: {
    minWidth: 32,
    height: 32,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...typography.labelMedium,
    color: colors.white,
    fontWeight: '700',
  },
  emptyText: {
    ...typography.bodySmall,
    color: colors.inkLighter,
    fontStyle: 'italic',
  },
});

const styles = StyleSheet.create({
  vizContainer: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.xl,
  },
  vizTitle: {
    ...typography.headlineMedium,
    color: colors.ink,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  vizSubtitle: {
    ...typography.bodyMedium,
    color: colors.inkLight,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  cellContainer: {
    alignItems: 'center',
  },
  pointerSlot: {
    height: 30,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  pointerLabel: {
    ...typography.labelSmall,
    fontWeight: 'bold',
  },
  cell: {
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: {
    ...typography.labelLarge,
  },
  cellTextSmall: {
    ...typography.labelMedium,
  },
  indexText: {
    ...typography.labelSmall,
    color: colors.inkLighter,
    marginTop: spacing.xs,
  },
  statBox: {
    flex: 1,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  statLabel: {
    ...typography.labelSmall,
    color: colors.inkLight,
    marginBottom: 2,
  },
  statValue: {
    ...typography.labelLarge,
    fontWeight: 'bold',
  },
  statusBox: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
    minHeight: 52,
    justifyContent: 'center',
  },
  statusText: {
    ...typography.bodySmall,
    color: colors.ink,
    textAlign: 'center',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  controlBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderBottomWidth: 4,
    borderBottomColor: 'rgba(0,0,0,0.18)',
  },
  explanation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  explanationText: {
    ...typography.bodySmall,
    color: colors.inkLight,
    flex: 1,
  },
});
