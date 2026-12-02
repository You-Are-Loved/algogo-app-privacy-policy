// The moment a practice problem is solved: a burst of confetti over the whole
// screen and a "Solved!" banner at the top of the results sheet.
//
// Usage, in a results BottomSheetModal:
//   overlay={celebrate ? <Confetti key={runId} /> : null}
//   ...
//   {celebrate ? <SolvedBanner detail="All 12 tests passed · 34 ms" firstSolve /> : <ResultSummary … />}
//
// Confetti fires once when it mounts; give it a new `key` to fire again.

import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  FadeInDown,
  SharedValue,
  ZoomIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors, spacing, borderRadius, typography, shadows } from '../theme';

// ---------------------------------------------------------------- confetti

const PALETTE = [colors.primary, colors.secondary, colors.accent, colors.pink, colors.purple, '#FFC800'];
const PER_CANNON = 34;
/** Seconds the burst lasts; pieces fade out over the last FADE seconds. */
const DURATION = 3.4;
const FADE = 0.8;
/** Air drag and gravity, tuned so pieces flutter down rather than drop. */
const DRAG = 2.6;
const GRAVITY = 560;

type Shape = 'rect' | 'dot' | 'strip';

interface Piece {
  x0: number;
  y0: number;
  vx: number;
  vy: number;
  /** Delay before this piece leaves the cannon, in seconds. */
  delay: number;
  spin: number;
  rot0: number;
  tumble: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  color: string;
  shape: Shape;
}

const between = (a: number, b: number) => a + Math.random() * (b - a);

function makePieces(width: number, height: number): Piece[] {
  const pieces: Piece[] = [];
  // Two cannons low on the left and right edges, aimed up and inward.
  for (const side of [-1, 1]) {
    for (let i = 0; i < PER_CANNON; i++) {
      const angle = between(52, 80) * (Math.PI / 180);
      const speed = between(900, 1750);
      const shape: Shape = i % 5 === 0 ? 'dot' : i % 3 === 0 ? 'strip' : 'rect';
      pieces.push({
        x0: side < 0 ? -8 : width + 8,
        y0: height * between(0.56, 0.64),
        vx: -side * Math.cos(angle) * speed,
        vy: -Math.sin(angle) * speed,
        delay: between(0, 0.18),
        spin: between(180, 720) * (Math.random() < 0.5 ? -1 : 1),
        rot0: between(0, 360),
        tumble: between(240, 900),
        swayAmp: between(8, 26),
        swayFreq: between(2.5, 6),
        swayPhase: between(0, Math.PI * 2),
        color: PALETTE[(i + (side > 0 ? 3 : 0)) % PALETTE.length],
        shape,
      });
    }
  }
  return pieces;
}

function ConfettiPiece({ piece, clock }: { piece: Piece; clock: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const t = Math.max(0, clock.value - piece.delay);
    const slow = 1 - Math.exp(-DRAG * t);
    // Linear drag with gravity, solved exactly: fast out of the cannon, then
    // a gentle fall at terminal speed GRAVITY / DRAG.
    const x = piece.x0 + (piece.vx / DRAG) * slow + Math.sin(t * piece.swayFreq + piece.swayPhase) * piece.swayAmp * slow;
    const y = piece.y0 + (piece.vy / DRAG) * slow + (GRAVITY / DRAG) * t - (GRAVITY / (DRAG * DRAG)) * slow;
    const fadeStart = DURATION - FADE;
    const opacity = clock.value <= piece.delay ? 0 : t < fadeStart ? 1 : Math.max(0, 1 - (t - fadeStart) / FADE);
    return {
      opacity,
      transform: [
        { translateX: x },
        { translateY: y },
        { rotate: `${piece.rot0 + piece.spin * t}deg` },
        { perspective: 400 },
        { rotateX: `${piece.tumble * t}deg` },
      ],
    };
  });
  return <Animated.View style={[styles.piece, SHAPES[piece.shape], { backgroundColor: piece.color }, style]} />;
}

/** A full-screen confetti burst. Fires on mount; touches pass straight through. */
export function Confetti() {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const clock = useSharedValue(0);
  const pieces = useMemo(() => makePieces(width, height), [width, height]);

  useEffect(() => {
    if (reduceMotion) return;
    clock.value = 0;
    clock.value = withTiming(DURATION + 0.2, { duration: (DURATION + 0.2) * 1000, easing: Easing.linear });
  }, [clock, reduceMotion]);

  if (reduceMotion) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pieces.map((p, i) => (
        <ConfettiPiece key={i} piece={p} clock={clock} />
      ))}
    </View>
  );
}

// ---------------------------------------------------------------- banner

interface SolvedBannerProps {
  /** One line under the title, e.g. "All 12 tests passed · 34 ms". */
  detail: string;
  /** True when this run is what marked the problem complete. */
  firstSolve?: boolean;
  title?: string;
}

/** The top of the results sheet when every test passes. */
export function SolvedBanner({ detail, firstSolve, title = 'Solved!' }: SolvedBannerProps) {
  const ring = useSharedValue(0);
  const glow = useSharedValue(0);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    ring.value = withDelay(140, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
    glow.value = withDelay(
      1000,
      withRepeat(withSequence(withTiming(1, { duration: 1100 }), withTiming(0, { duration: 1100 })), 2, false),
    );
  }, [ring, glow]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - ring.value),
    transform: [{ scale: 1 + ring.value * 0.9 }],
  }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.18 + glow.value * 0.14,
    transform: [{ scale: 1.22 + glow.value * 0.06 }],
  }));

  return (
    <View style={styles.banner} accessible accessibilityLabel={`${title} ${detail}`}>
      <View style={styles.badgeWrap}>
        <Animated.View style={[styles.halo, haloStyle]} />
        <Animated.View style={[styles.ring, ringStyle]} />
        <Animated.View entering={ZoomIn.springify().damping(11).stiffness(170)} style={styles.badge}>
          <Ionicons name="checkmark" size={42} color={colors.white} />
        </Animated.View>
        <Animated.View entering={ZoomIn.delay(260).duration(320)} style={[styles.sparkle, styles.sparkleRight]}>
          <Ionicons name="sparkles" size={20} color="#FFC800" />
        </Animated.View>
        <Animated.View entering={ZoomIn.delay(380).duration(320)} style={[styles.sparkle, styles.sparkleLeft]}>
          <Ionicons name="sparkles" size={15} color={colors.secondary} />
        </Animated.View>
      </View>

      <Animated.Text entering={FadeInDown.delay(140).duration(360)} style={styles.title}>
        {title}
      </Animated.Text>
      <Animated.Text entering={FadeInDown.delay(200).duration(360)} style={styles.detail}>
        {detail}
      </Animated.Text>
      {firstSolve && (
        <Animated.View entering={FadeInDown.delay(280).duration(360)} style={styles.pill}>
          <Ionicons name="checkmark-done" size={14} color={colors.primaryDark} />
          <Text style={styles.pillText}>Marked complete</Text>
        </Animated.View>
      )}
    </View>
  );
}

const BADGE = 76;

const SHAPES: Record<Shape, object> = {
  rect: { width: 8, height: 13, borderRadius: 2 },
  dot: { width: 9, height: 9, borderRadius: 4.5 },
  strip: { width: 4.5, height: 17, borderRadius: 2.25 },
};

const styles = StyleSheet.create({
  piece: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  banner: {
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  badgeWrap: {
    width: BADGE + 48,
    height: BADGE + 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  halo: {
    position: 'absolute',
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    backgroundColor: colors.primary,
  },
  ring: {
    position: 'absolute',
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    borderWidth: 3,
    borderColor: colors.primaryLight,
  },
  // Same chunky lip as the primary button.
  badge: {
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.button(colors.primaryDark),
  },
  sparkle: {
    position: 'absolute',
  },
  sparkleRight: {
    top: 2,
    right: 10,
  },
  sparkleLeft: {
    bottom: 10,
    left: 12,
  },
  title: {
    ...typography.screenTitle,
    textAlign: 'center',
  },
  detail: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.inkLight,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: `${colors.primary}1F`,
  },
  pillText: {
    ...typography.labelSmall,
    fontWeight: '700',
    color: colors.primaryDark,
  },
});
