// The cards the feed deals. Each is one white paper card on the light page,
// answered in place, and reports back through onAnswer so the feed can keep
// score. The pieces are the study tabs' own: QuizTab's answer options and
// explanation panel, the study CodeBlock, Badge, PrimaryButton, tinted icon
// tiles, so a card reads like the rest of the app.
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing, FadeInDown, FadeOut, LinearTransition, interpolate, useAnimatedStyle, useSharedValue, withSequence, withTiming,
} from 'react-native-reanimated';

import { colors, spacing, borderRadius, typography, shadows, difficultyColors, wrapSafe } from '../theme';
import { RichText } from '../components/ArticleTab';
import CodeBlock from '../components/CodeBlock';
import PrimaryButton from '../components/PrimaryButton';
import { Badge, SecondaryButton } from '../components/ui';
import { getPaywallFeatures } from '../data/stats';
import { FeedCode, FeedItem, FeedLink, ItemOf } from './generator';
import { CHIP_HEIGHT, OPTION_HEIGHT, frameMetrics } from './fit';

const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });
/**
 * The last guard: below this the text is too small to read and the options
 * too small to tap. The generator only deals cards that stay well above it
 * (see fit.ts), and anything still too tall is cut off at the footer rather
 * than drawn over it.
 */
const MIN_SCALE = 0.7;
const COUNT_WORDS = ['none', 'one', 'two', 'three', 'four', 'five'];

type Icon = keyof typeof Ionicons.glyphMap;

export interface CardProps<K extends FeedItem['kind'] = FeedItem['kind']> {
  item: ItemOf<K>;
  /** True while this card is the one on screen. */
  active: boolean;
  /** Tallest the card may be: the room between the header row and the tab bar. */
  maxHeight: number;
  onAnswer: (correct: boolean) => void;
  onLink: (link: FeedLink) => void;
  onUpgrade: () => void;
  /** Whether the linked problem needs a subscription this account lacks. */
  linkLocked: boolean;
}

// ---------------------------------------------------------------- shared pieces

/**
 * The paper card: a tinted icon tile with what kind of card this is and where
 * it comes from, the body, and a footer (by default the link to the topic or
 * problem it was drawn from).
 */
function Frame({
  item, label, maxHeight, children, onLink, linkLocked, footer,
}: {
  item: FeedItem;
  label: string;
  maxHeight: number;
  children: React.ReactNode;
  onLink: (l: FeedLink) => void;
  linkLocked: boolean;
  /** Replaces the default link row. */
  footer?: React.ReactNode;
}) {
  // On all but the largest phones the card's own spacing gives way to content;
  // fit.ts sizes cards with the same numbers.
  const m = frameMetrics(maxHeight);
  return (
    <View style={[styles.card, { padding: m.pad, maxHeight }]}>
      <View style={[styles.head, { marginBottom: m.headGap }]}>
        <View style={[styles.tile, { width: m.tile, height: m.tile, backgroundColor: `${item.tint}20` }]}>
          <Ionicons name={item.icon} size={m.tight ? 18 : 20} color={item.dark} />
        </View>
        <View style={styles.headText}>
          <Text style={styles.headLabel} numberOfLines={1}>{label}</Text>
          <Text style={styles.headSource} numberOfLines={1}>{item.source}</Text>
        </View>
      </View>
      <FitBox gap={m.gap}>{children}</FitBox>
      {footer !== undefined
        ? footer
        : item.link && <LinkRow item={item} link={item.link} locked={linkLocked} maxHeight={maxHeight} onPress={() => onLink(item.link!)} />}
    </View>
  );
}

/** A quiet footer row, like the "Keep studying" rows in a pattern article. */
function LinkRow({ item, link, locked, maxHeight, onPress }: {
  item: FeedItem; link: FeedLink; locked: boolean; maxHeight: number; onPress: () => void;
}) {
  const icon: Icon = locked ? 'lock-closed' : link.type === 'problem' ? 'code-slash-outline' : 'book-outline';
  const m = frameMetrics(maxHeight);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={locked ? `${link.label}. Needs Pro` : link.label}
      style={({ pressed }) => [
        styles.linkRow,
        { marginTop: m.footGap, paddingTop: m.linkPad, minHeight: m.linkHeight },
        pressed && styles.pressedFade,
      ]}
    >
      <View style={[styles.linkTile, { backgroundColor: locked ? colors.background : `${item.tint}15` }]}>
        <Ionicons name={icon} size={16} color={locked ? colors.inkLight : item.dark} />
      </View>
      <Text style={styles.linkText} numberOfLines={1}>{link.label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.inkLighter} />
    </Pressable>
  );
}

/**
 * Lays its children out at their natural height and, when the card has less
 * room than that, scales them down to fit. Cards hold text of very different
 * lengths and must not need their own scrolling (a page is already a vertical
 * swipe). The box asks for its natural height and is the only part of the card
 * allowed to shrink, so its measured height is exactly the room left over. The
 * generator deals cards that need little or no shrinking on this phone (see
 * fit.ts); past MIN_SCALE the box clips rather than draw over the footer.
 */
function FitBox({ children, gap }: { children: React.ReactNode; gap: number }) {
  const [room, setRoom] = useState(0);
  const [need, setNeed] = useState(0);
  const target = room > 0 && need > room + 0.5 ? Math.max(MIN_SCALE, room / need) : 1;
  const scale = useSharedValue(1);
  const shown = useSharedValue(0);
  const settled = useRef(false);
  useEffect(() => {
    // Nothing is known until both the content and the room it gets have been
    // measured; the box is asked for the content's height first, so its room
    // arrives a layout pass later.
    if (!need || !room) return;
    // The first fit is instant and the content stays hidden until then, so a
    // card never shows at full size and then visibly shrinks as it arrives.
    // Later changes (an explanation opening) ease in.
    if (!settled.current) {
      settled.current = true;
      scale.value = target;
      shown.value = 1;
    } else {
      scale.value = withTiming(target, { duration: 240, easing: Easing.out(Easing.cubic) });
    }
  }, [target, need, room, scale, shown]);
  // Opacity rides with the scale so both reach the screen in the same frame.
  const scaled = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ scale: scale.value }] }));
  return (
    <View style={[styles.fit, { height: need }]} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
      <Animated.View
        style={[styles.fitInner, { gap }, scaled]}
        onLayout={(e) => setNeed(e.nativeEvent.layout.height)}
      >
        {children}
      </Animated.View>
    </View>
  );
}

function Code({ code, tint, title }: { code: FeedCode; tint: string; title: string }) {
  return (
    <CodeBlock code={code.text} color={tint} label={code.label} language={code.python ? 'python' : 'auto'} title={title} />
  );
}

/**
 * QuizTab's answer options: letter tile, chunky lip, green when right, red
 * when wrong. Once answered, only the right option and the one picked stay,
 * which leaves room for the explanation without shrinking the card.
 */
function Options({
  options, correct, picked, onPick, mono,
}: {
  options: string[];
  correct: number;
  picked: number | null;
  onPick: (i: number) => void;
  mono?: boolean;
}) {
  const done = picked !== null;
  return (
    <View style={styles.options}>
      {options.map((option, i) => {
        const right = done && i === correct;
        const wrong = done && i === picked && i !== correct;
        if (done && !right && !wrong) return null;
        const letter = String.fromCharCode(65 + i);
        return (
          <Animated.View key={i} layout={LinearTransition.duration(220)} exiting={FadeOut.duration(160)}>
            <Pressable
              onPress={() => onPick(i)}
              disabled={done}
              accessibilityRole="button"
              accessibilityLabel={`${letter}: ${option}`}
              accessibilityState={{ selected: picked === i, disabled: done }}
              style={({ pressed }) => [
                styles.option,
                right && styles.optionRight,
                wrong && styles.optionWrong,
                pressed && !done && styles.pressedDown,
              ]}
            >
              <View style={[styles.letter, right && styles.letterRight, wrong && styles.letterWrong]}>
                <Text style={[styles.letterText, (right || wrong) && styles.letterTextOn]}>{letter}</Text>
              </View>
              {mono ? (
                <Text style={[styles.optionText, styles.optionMono]}>{option}</Text>
              ) : (
                // Diagnoses quote code (`<=`), which RichText sets in monospace.
                <RichText text={option} style={styles.optionText} />
              )}
              {right && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
              {wrong && <Ionicons name="close-circle" size={20} color={colors.error} />}
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

/** right and wrong as in QuizTab; close is done with a few slips; info is a hint nobody answered. */
type Tone = 'right' | 'wrong' | 'close' | 'info';
const TONE: Record<Tone, { color: string; dark: string; icon: Icon }> = {
  right: { color: colors.primary, dark: colors.primaryDark, icon: 'checkmark-circle' },
  wrong: { color: colors.error, dark: colors.errorDark, icon: 'close-circle' },
  close: { color: colors.accent, dark: colors.accentDark, icon: 'checkmark-circle' },
  info: { color: colors.secondary, dark: colors.secondaryDark, icon: 'bulb' },
};

/** QuizTab's explanation panel, coloured by how the answer went. */
function ResultPanel({ tone, title, text }: { tone: Tone; title: string; text?: string }) {
  const t = TONE[tone];
  return (
    <Animated.View
      entering={FadeInDown.duration(260)}
      style={[styles.result, { backgroundColor: `${t.color}15`, borderColor: `${t.color}30` }]}
    >
      <View style={styles.resultHead}>
        <Ionicons name={t.icon} size={20} color={t.color} />
        <Text style={[styles.resultTitle, { color: t.dark }]}>{title}</Text>
      </View>
      {!!text && <RichText text={text} style={styles.resultText} codeSize={13} />}
    </Animated.View>
  );
}

const shakeOnce = (v: { value: number }) => {
  v.value = withSequence(
    withTiming(-7, { duration: 50 }), withTiming(7, { duration: 50 }), withTiming(-4, { duration: 50 }), withTiming(0, { duration: 50 }),
  );
};

// ---------------------------------------------------------------- choice

const ChoiceCard = memo(function ChoiceCard({ item, maxHeight, onAnswer, onLink, linkLocked }: CardProps<'choice'>) {
  const [picked, setPicked] = useState<number | null>(null);
  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    onAnswer(i === item.correct);
  };
  const small = item.prompt.length > 110 || !!item.code || !!item.claim;
  return (
    <Frame item={item} label={item.kicker} maxHeight={maxHeight} onLink={onLink} linkLocked={linkLocked}>
      <RichText text={item.prompt} style={small ? styles.promptSmall : styles.prompt} codeSize={small ? 14 : 17} />
      {!!item.claim && (
        <View style={styles.claim}>
          <RichText text={item.claim} style={styles.claimText} />
        </View>
      )}
      {!!item.code && <Code code={item.code} tint={item.dark} title={item.source} />}
      <Options options={item.options} correct={item.correct} picked={picked} onPick={pick} mono={item.monoOptions} />
      {picked !== null && (
        <ResultPanel
          tone={picked === item.correct ? 'right' : 'wrong'}
          title={picked === item.correct ? 'Nice, that is right' : 'Not quite'}
          text={item.explanation}
        />
      )}
    </Frame>
  );
});

// ---------------------------------------------------------------- flashcard

const FlipCard = memo(function FlipCard({ item, maxHeight, onLink, linkLocked }: CardProps<'flip'>) {
  const [flipped, setFlipped] = useState(false);
  // Both faces are measured and the card takes the taller one, so neither side
  // is ever cut off and the card does not jump when it turns.
  const [frontH, setFrontH] = useState(0);
  const [backH, setBackH] = useState(0);
  const faceH = Math.max(frontH, backH, 160);
  const turn = useSharedValue(0);
  useEffect(() => { turn.value = withTiming(flipped ? 1 : 0, { duration: 420 }); }, [flipped, turn]);
  const front = useAnimatedStyle(() => ({
    opacity: turn.value < 0.5 ? 1 : 0,
    transform: [{ perspective: 900 }, { rotateY: `${interpolate(turn.value, [0, 1], [0, 180])}deg` }],
  }));
  const back = useAnimatedStyle(() => ({
    opacity: turn.value >= 0.5 ? 1 : 0,
    transform: [{ perspective: 900 }, { rotateY: `${interpolate(turn.value, [0, 1], [-180, 0])}deg` }],
  }));
  const [title, ...rest] = item.front.split('\n\n');
  return (
    <Frame item={item} label="Flashcard" maxHeight={maxHeight} onLink={onLink} linkLocked={linkLocked}>
      <Pressable
        style={{ height: faceH }}
        onPress={() => { Haptics.selectionAsync().catch(() => {}); setFlipped((f) => !f); }}
        accessibilityRole="button"
        accessibilityLabel={flipped ? 'Show the question' : 'Show the answer'}
      >
        <Animated.View
          style={[styles.face, { minHeight: faceH, borderBottomColor: item.tint }, front]}
          onLayout={(e) => setFrontH(e.nativeEvent.layout.height)}
        >
          <Badge label="Question" icon="help-circle-outline" color={item.dark} />
          <RichText text={title} style={item.front.length > 150 ? styles.promptSmall : styles.prompt} />
          {rest.length > 0 && <RichText text={rest.join('\n\n')} style={styles.body} />}
          <View style={styles.flipHint}>
            <Ionicons name="sync" size={14} color={colors.inkLight} />
            <Text style={styles.hint}>Tap to flip</Text>
          </View>
        </Animated.View>
        <Animated.View
          style={[
            styles.face,
            { minHeight: faceH, backgroundColor: `${item.tint}12`, borderColor: `${item.tint}55`, borderBottomColor: item.dark },
            back,
          ]}
          onLayout={(e) => setBackH(e.nativeEvent.layout.height)}
        >
          <Badge label="Answer" icon="checkmark-circle-outline" color={item.dark} />
          <RichText text={item.back} style={item.back.length > 260 ? styles.body : styles.answer} />
        </Animated.View>
      </Pressable>
    </Frame>
  );
});

// ---------------------------------------------------------------- line ordering

const OrderCard = memo(function OrderCard({ item, maxHeight, onAnswer, onLink, linkLocked }: CardProps<'order'>) {
  // Lines placed so far, by index, in the order they went in. A shorter
  // version of the card starts with its opening lines already in place.
  const [order, setOrder] = useState<number[]>(() => item.lines.map((_, i) => i).slice(0, item.given));
  // Chips still to place, by line index, in the order they are shown.
  const [loose, setLoose] = useState<number[]>(item.start);
  const [mistakes, setMistakes] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const done = loose.length === 0;
  const tap = (chip: number) => {
    if (done) return;
    const placed = new Set(order);
    const first = item.lines.findIndex((_, i) => !placed.has(i));
    // What may go next: the first line left, or a line free to trade places
    // with it (two declarations that do not use each other).
    const next = item.lines.map((_, i) => i).filter((i) => !placed.has(i) && item.groups[i] === item.groups[first]);
    // Lines that read the same once trimmed differ only by indent, which the
    // chips hide, so either of them will do.
    const text = item.lines[chip].trim();
    const line = next.includes(chip) ? chip : next.find((i) => item.lines[i].trim() === text);
    if (line !== undefined) {
      Haptics.selectionAsync().catch(() => {});
      const rest = loose.filter((i) => i !== chip);
      setOrder([...order, line]);
      setLoose(rest);
      setWrong(null);
      if (!rest.length) onAnswer(mistakes === 0);
    } else {
      setMistakes((m) => m + 1);
      setWrong(chip);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      shakeOnce(shake);
    }
  };
  const comment = item.python ? '#' : item.codeLabel === 'SQL' ? '--' : '//';
  const built = order.length ? order.map((i) => item.lines[i]).join('\n') : `${comment} Tap the line that comes first`;
  return (
    <Frame item={item} label="Put it in order" maxHeight={maxHeight} onLink={onLink} linkLocked={linkLocked}>
      <RichText text={item.title} style={styles.promptSmall} codeSize={14} />
      <CodeBlock
        code={built}
        color={item.dark}
        label={item.codeLabel}
        language={item.python ? 'python' : 'auto'}
        title={item.source}
      />
      {!done && (
        <Animated.View style={[styles.chips, shakeStyle]}>
          {/* Indentation would give the order away, so the loose lines are shown flush left. */}
          {loose.map((i) => (
            <Pressable
              key={i}
              onPress={() => tap(i)}
              accessibilityRole="button"
              accessibilityLabel={`Line: ${item.lines[i].trim()}`}
              style={({ pressed }) => [styles.chip, wrong === i && styles.chipWrong, pressed && styles.pressedDown]}
            >
              {/* Never cut short: the end of a line can be what tells it from another. */}
              <Text style={styles.chipText}>{item.lines[i].trim()}</Text>
            </Pressable>
          ))}
        </Animated.View>
      )}
      {done && (
        <ResultPanel
          tone={mistakes === 0 ? 'right' : 'close'}
          title={mistakes === 0 ? 'In order, first try' : `In order, with ${mistakes} wrong tap${mistakes > 1 ? 's' : ''}`}
        />
      )}
    </Frame>
  );
});

// ---------------------------------------------------------------- matching

const MatchCard = memo(function MatchCard({ item, maxHeight, onAnswer, onLink, linkLocked }: CardProps<'match'>) {
  const [left, setLeft] = useState<number | null>(null);
  const [solved, setSolved] = useState<number[]>([]);
  const [miss, setMiss] = useState<{ l: number; r: number } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const done = solved.length === item.left.length;
  const tapRight = (r: number) => {
    if (left === null || solved.includes(left)) return;
    if (item.answer[left] === r) {
      Haptics.selectionAsync().catch(() => {});
      const next = [...solved, left];
      setSolved(next);
      setLeft(null);
      setMiss(null);
      if (next.length === item.left.length) onAnswer(mistakes === 0);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      setMistakes((m) => m + 1);
      setMiss({ l: left, r });
    }
  };
  const solvedRight = solved.map((l) => item.answer[l]);
  // One row per pair of cells, so the two cells beside each other always share
  // a height and a long answer just makes its row taller.
  return (
    <Frame item={item} label="Match the pairs" maxHeight={maxHeight} onLink={onLink} linkLocked={linkLocked}>
      <Text style={styles.promptSmall}>{item.title}</Text>
      <View style={styles.matchRows}>
        {item.left.map((leftText, i) => {
          const leftSolved = solved.includes(i);
          const rightSolved = solvedRight.includes(i);
          return (
            <View key={i} style={styles.matchRow}>
              <Pressable
                onPress={() => { if (!leftSolved) { Haptics.selectionAsync().catch(() => {}); setLeft(i); setMiss(null); } }}
                disabled={leftSolved}
                accessibilityRole="button"
                accessibilityLabel={leftText}
                accessibilityState={{ selected: left === i, disabled: leftSolved }}
                style={[
                  styles.matchCell,
                  left === i && styles.matchPicked,
                  leftSolved && styles.optionRight,
                  miss?.l === i && styles.optionWrong,
                ]}
              >
                <Text style={styles.matchText}>{leftText}</Text>
              </Pressable>
              <Pressable
                onPress={() => tapRight(i)}
                disabled={rightSolved}
                accessibilityRole="button"
                accessibilityLabel={item.right[i]}
                accessibilityState={{ disabled: rightSolved }}
                style={[styles.matchCell, rightSolved && styles.optionRight, miss?.r === i && styles.optionWrong]}
              >
                <Text style={styles.matchText}>{item.right[i]}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
      {done ? (
        <ResultPanel
          tone={mistakes === 0 ? 'right' : 'close'}
          title={`All ${COUNT_WORDS[item.left.length] ?? item.left.length}, ${mistakes === 0 ? 'no misses' : `with ${mistakes} miss${mistakes > 1 ? 'es' : ''}`}`}
        />
      ) : (
        <Text style={styles.hintCentered}>
          {left === null ? 'Tap an item on the left, then its partner on the right.' : 'Now tap its partner on the right.'}
        </Text>
      )}
    </Frame>
  );
});

// ---------------------------------------------------------------- problem

const ProblemCard = memo(function ProblemCard({ item, maxHeight, onAnswer, onLink, linkLocked }: CardProps<'problem'>) {
  const [picked, setPicked] = useState<number | null>(null);
  const [nudge, setNudge] = useState(false);
  const quiz = item.quiz;
  const pick = (i: number) => {
    if (!quiz || picked !== null) return;
    setPicked(i);
    onAnswer(i === quiz.correct);
  };
  const difficulty = item.difficulty as keyof typeof difficultyColors | undefined;
  const solve = (
    <PrimaryButton
      label={linkLocked ? 'Solve it with Pro' : 'Solve it'}
      icon={linkLocked ? 'lock-closed' : 'arrow-forward'}
      onPress={() => onLink(item.link!)}
      style={{ marginTop: frameMetrics(maxHeight).footGap }}
    />
  );
  return (
    <Frame item={item} label="Practice problem" maxHeight={maxHeight} onLink={onLink} linkLocked={linkLocked} footer={item.link ? solve : null}>
      <View style={styles.badgeRow}>
        <Badge label={`#${item.number}`} />
        {!!difficulty && difficultyColors[difficulty] && <Badge label={difficulty} color={difficultyColors[difficulty]} />}
      </View>
      <Text style={styles.title}>{item.title}</Text>
      <RichText text={item.excerpt} style={styles.body} />
      {quiz ? (
        <>
          <Text style={styles.subPrompt}>{quiz.prompt}</Text>
          <Options options={quiz.options} correct={quiz.correct} picked={picked} onPick={pick} />
          {picked !== null && (
            <ResultPanel
              tone={picked === quiz.correct ? 'right' : 'wrong'}
              title={picked === quiz.correct ? `Right idea: ${quiz.options[quiz.correct]}` : `Not quite: it is ${quiz.options[quiz.correct]}`}
              text={item.approach}
            />
          )}
        </>
      ) : !!item.approach && (
        nudge ? (
          <ResultPanel tone="info" title="A nudge" text={item.approach} />
        ) : (
          <SecondaryButton
            label="Stuck? Show a nudge"
            icon="bulb-outline"
            onPress={() => { Haptics.selectionAsync().catch(() => {}); setNudge(true); }}
          />
        )
      )}
    </Frame>
  );
});

// ---------------------------------------------------------------- tip and upsell

const TipCard = memo(function TipCard({ item, maxHeight, onLink, linkLocked }: CardProps<'tip'>) {
  return (
    <Frame item={item} label={item.kicker} maxHeight={maxHeight} onLink={onLink} linkLocked={linkLocked}>
      <Text style={styles.title}>{item.title}</Text>
      <RichText text={item.text} style={item.text.length < 200 && !item.code ? styles.reading : styles.body} codeSize={14} />
      {!!item.code && <Code code={item.code} tint={item.dark} title={item.title} />}
    </Frame>
  );
});

const UpsellCard = memo(function UpsellCard({ item, maxHeight, onUpgrade, onLink }: CardProps<'upsell'>) {
  // The same feature lines the paywall leads with, so the pitch never disagrees with it.
  const features = useMemo(() => getPaywallFeatures().slice(0, 3), []);
  return (
    <Frame
      item={item}
      label="Algogo Pro"
      maxHeight={maxHeight}
      onLink={onLink}
      linkLocked={false}
      footer={
        <View style={styles.upsellFooter}>
          <PrimaryButton label="Unlock everything" icon="arrow-forward" onPress={onUpgrade} />
          <Text style={styles.hintCentered}>Or keep swiping</Text>
        </View>
      }
    >
      <Text style={styles.title}>There is a lot more behind this</Text>
      <Text style={styles.body}>
        The free feed deals from the open topics and the first problems of each track. Pro opens the whole bank to it.
      </Text>
      <View style={styles.features}>
        {features.map((f, i) => (
          <View key={i} style={styles.feature}>
            <View style={[styles.featureTile, { backgroundColor: `${colors.primary}15` }]}>
              <Ionicons name={f.icon} size={18} color={colors.primaryDark} />
            </View>
            <Text style={styles.featureText}>{f.text}</Text>
          </View>
        ))}
      </View>
    </Frame>
  );
});

// ---------------------------------------------------------------- page

export const FeedCard = memo(function FeedCard(
  props: Omit<CardProps, 'maxHeight'> & { height: number; padTop: number; padBottom: number },
) {
  const { item, height, padTop, padBottom, ...rest } = props;
  const maxHeight = Math.max(200, height - padTop - padBottom);
  const content = useMemo(() => {
    const p = { ...rest, maxHeight };
    switch (item.kind) {
      case 'choice': return <ChoiceCard item={item} {...p} />;
      case 'flip': return <FlipCard item={item} {...p} />;
      case 'order': return <OrderCard item={item} {...p} />;
      case 'match': return <MatchCard item={item} {...p} />;
      case 'problem': return <ProblemCard item={item} {...p} />;
      case 'tip': return <TipCard item={item} {...p} />;
      case 'upsell': return <UpsellCard item={item} {...p} />;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, maxHeight, rest.linkLocked, rest.onAnswer, rest.onLink, rest.onUpgrade]);
  return (
    <View style={[styles.page, { height, paddingTop: padTop, paddingBottom: padBottom }]}>
      <View style={styles.pageInner}>{content}</View>
    </View>
  );
});

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageInner: {
    width: '100%',
    maxWidth: 560,
    alignItems: 'stretch',
  },
  // The paper card: white face, 1.5 border, a thicker grey lip, soft shadow.
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderBottomWidth: 4,
    borderBottomColor: colors.borderDark,
    ...shadows.sm,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  tile: {
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: { flex: 1 },
  headLabel: {
    ...typography.labelLarge,
    color: colors.ink,
  },
  headSource: {
    ...typography.bodySmall,
    color: colors.inkLight,
    marginTop: 1,
  },
  // Only this part of the card may shrink; see FitBox. It clips, so content
  // that would still not fit at MIN_SCALE never draws over the footer.
  fit: {
    flexShrink: 1,
    minHeight: 0,
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  fitInner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    transformOrigin: 'top',
  },
  prompt: {
    ...typography.headlineLarge,
    lineHeight: wrapSafe(28),
    color: colors.ink,
  },
  promptSmall: {
    ...typography.headlineSmall,
    lineHeight: wrapSafe(23),
    color: colors.ink,
  },
  subPrompt: {
    ...typography.headlineSmall,
    color: colors.ink,
    marginBottom: -spacing.xs,
  },
  title: {
    ...typography.displaySmall,
    lineHeight: wrapSafe(30),
    fontWeight: '800',
    letterSpacing: -0.3,
    color: colors.ink,
  },
  body: {
    ...typography.bodyMedium,
    lineHeight: wrapSafe(22),
    color: colors.ink,
  },
  reading: {
    ...typography.bodyLarge,
    fontSize: 17,
    lineHeight: wrapSafe(26),
    color: colors.ink,
  },
  answer: {
    ...typography.bodyLarge,
    lineHeight: wrapSafe(25),
    color: colors.ink,
  },
  hint: {
    ...typography.bodySmall,
    color: colors.inkLight,
  },
  hintCentered: {
    ...typography.bodySmall,
    lineHeight: wrapSafe(18),
    color: colors.inkLight,
    textAlign: 'center',
  },
  claim: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
  },
  claimText: {
    ...typography.bodyMedium,
    lineHeight: wrapSafe(22),
    color: colors.ink,
  },
  options: {
    gap: spacing.sm + 2,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: OPTION_HEIGHT,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    borderBottomWidth: 4,
    borderBottomColor: colors.borderDark,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
  },
  optionRight: {
    borderColor: colors.primary,
    borderBottomColor: colors.primaryDark,
    backgroundColor: `${colors.primary}15`,
  },
  optionWrong: {
    borderColor: colors.error,
    borderBottomColor: colors.errorDark,
    backgroundColor: `${colors.error}15`,
  },
  pressedDown: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  pressedFade: {
    opacity: 0.6,
  },
  letter: {
    width: 30,
    height: 30,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterRight: { backgroundColor: colors.primary },
  letterWrong: { backgroundColor: colors.error },
  letterText: {
    ...typography.labelLarge,
    color: colors.ink,
  },
  letterTextOn: { color: colors.white },
  optionText: {
    ...typography.bodyMedium,
    lineHeight: wrapSafe(20),
    color: colors.ink,
    flex: 1,
  },
  optionMono: {
    fontFamily: MONO,
    fontWeight: '600',
  },
  result: {
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    padding: spacing.md,
    gap: spacing.sm,
  },
  resultHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  resultTitle: {
    ...typography.labelLarge,
    lineHeight: wrapSafe(20),
    flex: 1,
  },
  resultText: {
    ...typography.bodyMedium,
    lineHeight: wrapSafe(21),
    color: colors.ink,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderTopWidth: 1.5,
    borderTopColor: colors.border,
  },
  linkTile: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: {
    ...typography.labelLarge,
    color: colors.ink,
    flex: 1,
  },
  face: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    gap: spacing.md,
    justifyContent: 'center',
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    borderBottomWidth: 5,
    backfaceVisibility: 'hidden',
  },
  flipHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  chips: {
    gap: spacing.sm,
  },
  chip: {
    minHeight: CHIP_HEIGHT,
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderBottomWidth: 3,
    borderBottomColor: colors.borderDark,
  },
  chipWrong: {
    borderColor: colors.error,
    borderBottomColor: colors.errorDark,
    backgroundColor: `${colors.error}15`,
  },
  chipText: {
    fontFamily: MONO,
    fontSize: 12.5,
    lineHeight: wrapSafe(18),
    color: colors.ink,
  },
  matchRows: {
    gap: spacing.sm,
  },
  matchRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  matchCell: {
    flex: 1,
    minHeight: 56,
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    borderBottomWidth: 4,
    borderBottomColor: colors.borderDark,
  },
  // QuizTab's "selected" state, in the learning blue.
  matchPicked: {
    borderColor: colors.secondary,
    borderBottomColor: colors.secondaryDark,
    backgroundColor: `${colors.secondary}10`,
  },
  matchText: {
    ...typography.labelMedium,
    fontSize: 13,
    lineHeight: wrapSafe(18),
    color: colors.ink,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: -spacing.sm,
  },
  upsellFooter: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  features: {
    gap: spacing.md,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  featureTile: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    ...typography.bodyMedium,
    lineHeight: wrapSafe(20),
    color: colors.ink,
    flex: 1,
  },
});
