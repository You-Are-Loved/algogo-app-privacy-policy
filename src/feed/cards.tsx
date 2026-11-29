// The cards the feed deals. Each fills the screen, is answered in place, and
// reports back through onAnswer so the feed can keep score.
import React, { memo, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, {
  FadeIn, FadeInDown, interpolate, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';

import { RichText } from '../components/ArticleTab';
import { TAB_BAR_CLEARANCE } from '../components/AnimatedTabBar';
import { FeedItem, FeedLink, ItemOf } from './generator';

const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });
const GOOD = '#34D399';
const BAD = '#F87171';

export interface CardProps<K extends FeedItem['kind'] = FeedItem['kind']> {
  item: ItemOf<K>;
  /** True while this card is the one on screen. */
  active: boolean;
  onAnswer: (correct: boolean) => void;
  onLink: (link: FeedLink) => void;
  onUpgrade: () => void;
  /** Whether the linked problem needs a subscription this account lacks. */
  linkLocked: boolean;
}

/** Mixes a colour toward near-black so any category tint works as a dark backdrop. */
function shade(hex: string, keep: number): string {
  const v = parseInt(hex.slice(1), 16);
  const mix = (c: number, base: number) => Math.round(c * keep + base * (1 - keep)).toString(16).padStart(2, '0');
  return `#${mix((v >> 16) & 255, 14)}${mix((v >> 8) & 255, 16)}${mix(v & 255, 30)}`;
}

/** Lightens a tint so it reads as text on the dark card. */
function bright(hex: string): string {
  const v = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c * 0.62 + 255 * 0.38).toString(16).padStart(2, '0');
  return `#${mix((v >> 16) & 255)}${mix((v >> 8) & 255)}${mix(v & 255)}`;
}

const rich = { codeStyle: { color: '#E9D5FF', backgroundColor: 'rgba(255,255,255,0.12)', fontSize: 14 }, boldStyle: { color: '#FFFFFF' } };

function CodeBox({ code, small }: { code: string; small?: boolean }) {
  return (
    <View style={styles.code}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.codePad}>
        <Text style={[styles.codeText, small && styles.codeTextSmall]}>{code}</Text>
      </ScrollView>
    </View>
  );
}

function Frame({
  item, kicker, children, onLink, linkLocked,
}: { item: FeedItem; kicker: string; children: React.ReactNode; onLink: (l: FeedLink) => void; linkLocked: boolean }) {
  const light = bright(item.tint);
  return (
    <LinearGradient colors={[shade(item.tint, 0.5), shade(item.tint, 0.2), '#0B0D18']} locations={[0, 0.45, 1]} style={styles.frame}>
      <View style={styles.inner}>
        <View style={styles.head}>
          <View style={[styles.headIcon, { backgroundColor: `${light}26` }]}>
            <Ionicons name={item.icon} size={18} color={light} />
          </View>
          <View style={styles.headText}>
            <Text style={[styles.kicker, { color: light }]}>{kicker.toUpperCase()}</Text>
            <Text style={styles.source} numberOfLines={1}>{item.source}</Text>
          </View>
        </View>
        <FitBox>{children}</FitBox>
        {item.link && (
          <Pressable style={styles.link} onPress={() => onLink(item.link!)} hitSlop={6}>
            <Ionicons name={linkLocked ? 'lock-closed' : item.link.type === 'problem' ? 'code-slash' : 'book'} size={15} color="#E6EAF7" />
            <Text style={styles.linkText}>{item.link.label}</Text>
            <Ionicons name="arrow-forward" size={15} color="#E6EAF7" />
          </Pressable>
        )}
      </View>
    </LinearGradient>
  );
}

/**
 * Lays its children out at their natural height and, when that is taller than
 * the room available, scales them down to fit. Cards hold text of very
 * different lengths and must never be clipped or need their own scrolling.
 */
function FitBox({ children }: { children: React.ReactNode }) {
  const [room, setRoom] = useState(0);
  const [need, setNeed] = useState(0);
  const scale = room > 0 && need > room ? Math.max(0.6, room / need) : 1;
  return (
    <View style={styles.fit} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
      <View
        style={[styles.fitInner, { top: Math.max(0, (room - need * scale) / 2), transform: [{ scale }], opacity: room > 0 ? 1 : 0 }]}
        onLayout={(e) => setNeed(e.nativeEvent.layout.height)}
      >
        {children}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- choice

const ChoiceCard = memo(function ChoiceCard({ item, onAnswer, onLink, linkLocked }: CardProps<'choice'>) {
  const [picked, setPicked] = useState<number | null>(null);
  const done = picked !== null;
  const pick = (i: number) => {
    if (done) return;
    setPicked(i);
    onAnswer(i === item.correct);
  };
  const long = item.options.some((o) => o.length > 70);
  return (
    <Frame item={item} kicker={item.kicker} onLink={onLink} linkLocked={linkLocked}>
      <RichText text={item.prompt} style={[styles.prompt, (item.prompt.length > 110 || !!item.code) && styles.promptSmall]} numberOfLines={item.code ? 4 : 9} {...rich} />
      {!!item.claim && (
        <View style={styles.claim}>
          <RichText text={item.claim} style={styles.claimText} numberOfLines={8} {...rich} />
        </View>
      )}
      {!!item.code && <CodeBox code={item.code} small={item.code.split('\n').length > 10} />}
      <View style={styles.options}>
        {item.options.map((option, i) => {
          const right = done && i === item.correct;
          const wrong = done && i === picked && i !== item.correct;
          return (
            <Pressable
              key={i}
              onPress={() => pick(i)}
              style={[styles.option, right && styles.optionRight, wrong && styles.optionWrong, done && !right && !wrong && styles.optionFaded]}
            >
              <Text
                style={[styles.optionText, item.monoOptions && styles.optionMono, long && styles.optionTextSmall]}
                numberOfLines={long ? 4 : 3}
              >
                {option}
              </Text>
              {right && <Ionicons name="checkmark-circle" size={20} color={GOOD} />}
              {wrong && <Ionicons name="close-circle" size={20} color={BAD} />}
            </Pressable>
          );
        })}
      </View>
      {done && !!item.explanation && (
        <Animated.View entering={FadeInDown.duration(260)}>
          <RichText text={item.explanation} style={styles.explain} numberOfLines={item.code ? 3 : 5} {...rich} />
        </Animated.View>
      )}
    </Frame>
  );
});

// ---------------------------------------------------------------- flashcard

const FlipCard = memo(function FlipCard({ item, onLink, linkLocked }: CardProps<'flip'>) {
  const [flipped, setFlipped] = useState(false);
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
    <Frame item={item} kicker="Flashcard" onLink={onLink} linkLocked={linkLocked}>
      <Pressable
        style={[styles.flip, { height: 420 }]}
        onPress={() => { Haptics.selectionAsync().catch(() => {}); setFlipped((f) => !f); }}
        accessibilityLabel={flipped ? 'Show the question' : 'Show the answer'}
      >
        <Animated.View style={[styles.flipFace, front]}>
          <Text style={styles.flipLabel}>QUESTION</Text>
          <RichText text={title} style={[styles.prompt, item.front.length > 150 && styles.promptSmall]} numberOfLines={6} {...rich} />
          {rest.length > 0 && <RichText text={rest.join('\n\n')} style={styles.flipDetail} numberOfLines={7} {...rich} />}
          <View style={styles.flipHint}>
            <Ionicons name="sync" size={14} color="#AEB6D4" />
            <Text style={styles.flipHintText}>Tap to see the answer</Text>
          </View>
        </Animated.View>
        <Animated.View style={[styles.flipFace, styles.flipBack, back]}>
          <Text style={[styles.flipLabel, { color: GOOD }]}>ANSWER</Text>
          <RichText text={item.back} style={[styles.answer, item.back.length > 260 && styles.answerSmall]} numberOfLines={14} {...rich} />
        </Animated.View>
      </Pressable>
    </Frame>
  );
});

// ---------------------------------------------------------------- line ordering

const OrderCard = memo(function OrderCard({ item, onAnswer, onLink, linkLocked }: CardProps<'order'>) {
  const [placed, setPlaced] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const done = placed === item.lines.length;
  const tap = (lineIndex: number) => {
    if (done) return;
    if (lineIndex === placed) {
      Haptics.selectionAsync().catch(() => {});
      const next = placed + 1;
      setPlaced(next);
      setWrong(null);
      if (next === item.lines.length) onAnswer(mistakes === 0);
    } else {
      setMistakes((m) => m + 1);
      setWrong(lineIndex);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      shake.value = withSequence(withTiming(-7, { duration: 50 }), withTiming(7, { duration: 50 }), withTiming(-4, { duration: 50 }), withTiming(0, { duration: 50 }));
    }
  };
  // Indentation would give the order away, so the loose lines are shown flush left.
  const loose = item.start.filter((i) => i >= placed);
  return (
    <Frame item={item} kicker="Put it in order" onLink={onLink} linkLocked={linkLocked}>
      <RichText text={item.title} style={styles.promptSmall} numberOfLines={3} {...rich} />
      <View style={styles.orderBuilt}>
        {placed === 0 && <Text style={styles.orderEmpty}>Tap the line that comes first</Text>}
        {item.lines.slice(0, placed).map((line, i) => (
          <Animated.Text key={i} entering={FadeIn.duration(200)} style={styles.orderLine} numberOfLines={1}>{line}</Animated.Text>
        ))}
      </View>
      <Animated.View style={[styles.orderLoose, shakeStyle]}>
        {loose.map((i) => (
          <Pressable key={i} onPress={() => tap(i)} style={[styles.chip, wrong === i && styles.chipWrong]}>
            <Text style={styles.chipText} numberOfLines={1}>{item.lines[i].trim()}</Text>
          </Pressable>
        ))}
      </Animated.View>
      {done && (
        <Animated.Text entering={FadeInDown.duration(260)} style={[styles.explain, { color: GOOD }]}>
          {mistakes === 0 ? 'In order, first try.' : `In order, with ${mistakes} wrong tap${mistakes > 1 ? 's' : ''}.`}
        </Animated.Text>
      )}
    </Frame>
  );
});

// ---------------------------------------------------------------- matching

const MatchCard = memo(function MatchCard({ item, onAnswer, onLink, linkLocked }: CardProps<'match'>) {
  const [left, setLeft] = useState<number | null>(null);
  const [solved, setSolved] = useState<number[]>([]);
  const [miss, setMiss] = useState<{ l: number; r: number } | null>(null);
  const [mistakes, setMistakes] = useState(0);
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
  return (
    <Frame item={item} kicker="Match the pairs" onLink={onLink} linkLocked={linkLocked}>
      <Text style={styles.promptSmall}>{item.title}</Text>
      <View style={styles.matchRow}>
        <View style={styles.matchColumn}>
          {item.left.map((text, i) => {
            const isSolved = solved.includes(i);
            return (
              <Pressable
                key={i}
                onPress={() => { if (!isSolved) { setLeft(i); setMiss(null); } }}
                style={[styles.matchCell, left === i && styles.matchPicked, isSolved && styles.optionRight, miss?.l === i && styles.optionWrong]}
              >
                <Text style={styles.matchText} numberOfLines={5}>{text}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.matchColumn}>
          {item.right.map((text, r) => {
            const isSolved = solvedRight.includes(r);
            return (
              <Pressable key={r} onPress={() => tapRight(r)} style={[styles.matchCell, isSolved && styles.optionRight, miss?.r === r && styles.optionWrong]}>
                <Text style={styles.matchText} numberOfLines={5}>{text}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Text style={styles.matchHint}>
        {solved.length === item.left.length
          ? mistakes === 0 ? 'All four, no misses.' : `All four, with ${mistakes} miss${mistakes > 1 ? 'es' : ''}.`
          : left === null ? 'Tap an item on the left, then its partner on the right.' : 'Now tap its partner on the right.'}
      </Text>
    </Frame>
  );
});

// ---------------------------------------------------------------- problem, tip, upsell

const ProblemCard = memo(function ProblemCard({ item, onLink, linkLocked }: CardProps<'problem'>) {
  const [open, setOpen] = useState(false);
  return (
    <Frame item={item} kicker="Practice problem" onLink={onLink} linkLocked={linkLocked}>
      <View style={styles.problemMeta}>
        <Text style={styles.problemNumber}>#{item.number}</Text>
        {!!item.difficulty && (
          <View style={[styles.pill, { borderColor: item.difficulty === 'Easy' ? GOOD : item.difficulty === 'Hard' ? BAD : '#FBBF24' }]}>
            <Text style={styles.pillText}>{item.difficulty}</Text>
          </View>
        )}
      </View>
      <Text style={styles.title}>{item.title}</Text>
      <RichText text={item.excerpt} style={styles.reading} numberOfLines={open ? 5 : 10} {...rich} />
      {!!item.approach && (
        open ? (
          <Animated.View entering={FadeInDown.duration(260)} style={styles.claim}>
            <Text style={styles.flipLabel}>A NUDGE</Text>
            <RichText text={item.approach} style={styles.claimText} numberOfLines={8} {...rich} />
          </Animated.View>
        ) : (
          <Pressable style={styles.ghost} onPress={() => { Haptics.selectionAsync().catch(() => {}); setOpen(true); }}>
            <Ionicons name="bulb-outline" size={16} color="#E6EAF7" />
            <Text style={styles.ghostText}>Think first, then tap for a nudge</Text>
          </Pressable>
        )
      )}
    </Frame>
  );
});

const TipCard = memo(function TipCard({ item, onLink, linkLocked }: CardProps<'tip'>) {
  return (
    <Frame item={item} kicker={item.kicker} onLink={onLink} linkLocked={linkLocked}>
      <Text style={styles.title}>{item.title}</Text>
      <RichText text={item.text} style={[styles.reading, item.text.length < 200 && styles.readingLarge]} numberOfLines={item.code ? 7 : 13} {...rich} />
      {!!item.code && <CodeBox code={item.code.replace(/\s+$/, '')} small />}
    </Frame>
  );
});

const UpsellCard = memo(function UpsellCard({ item, onUpgrade, onLink }: CardProps<'upsell'>) {
  return (
    <Frame item={item} kicker="Algogo Pro" onLink={onLink} linkLocked={false}>
      <Text style={styles.title}>There is a lot more behind this.</Text>
      <Text style={styles.reading}>
        The free feed draws on the open topics and the first problems of each track. Pro adds every topic, every pattern article and the full problem bank to what gets dealt here.
      </Text>
      <Pressable style={styles.cta} onPress={onUpgrade}>
        <Text style={styles.ctaText}>See Pro</Text>
        <Ionicons name="arrow-forward" size={18} color="#0B0D18" />
      </Pressable>
      <Text style={styles.matchHint}>Or keep swiping.</Text>
    </Frame>
  );
});

export const FeedCard = memo(function FeedCard(props: CardProps & { height: number }) {
  const { item, height, ...rest } = props;
  const content = useMemo(() => {
    switch (item.kind) {
      case 'choice': return <ChoiceCard item={item} {...rest} />;
      case 'flip': return <FlipCard item={item} {...rest} />;
      case 'order': return <OrderCard item={item} {...rest} />;
      case 'match': return <MatchCard item={item} {...rest} />;
      case 'problem': return <ProblemCard item={item} {...rest} />;
      case 'tip': return <TipCard item={item} {...rest} />;
      case 'upsell': return <UpsellCard item={item} {...rest} />;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, rest.linkLocked, rest.onAnswer, rest.onLink, rest.onUpgrade]);
  return <View style={{ height }}>{content}</View>;
});

const styles = StyleSheet.create({
  frame: { flex: 1 },
  inner: {
    flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center',
    paddingHorizontal: 22, paddingTop: 128, paddingBottom: TAB_BAR_CLEARANCE + 14,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  headIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headText: { flex: 1 },
  kicker: { fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  source: { fontSize: 14, fontWeight: '700', color: '#C7CEE4', marginTop: 1 },
  fit: { flex: 1 },
  fitInner: { position: 'absolute', left: 0, right: 0, gap: 16, transformOrigin: 'top center' },
  prompt: { fontSize: 24, lineHeight: 32, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.3 },
  promptSmall: { fontSize: 17, lineHeight: 25, fontWeight: '700', color: '#F3F5FC', letterSpacing: 0 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 },
  reading: { fontSize: 17, lineHeight: 27, fontWeight: '500', color: '#DDE2F3' },
  readingLarge: { fontSize: 20, lineHeight: 30 },
  claim: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 14, borderLeftWidth: 3, borderLeftColor: 'rgba(255,255,255,0.35)' },
  claimText: { fontSize: 15, lineHeight: 23, fontWeight: '500', color: '#E6EAF7' },
  code: { backgroundColor: 'rgba(5,7,16,0.72)', borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.14)' },
  codePad: { padding: 14 },
  codeText: { fontFamily: MONO, fontSize: 12.5, lineHeight: 19, color: '#DCE1F5' },
  codeTextSmall: { fontSize: 11, lineHeight: 16 },
  options: { gap: 10 },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingVertical: 12, paddingHorizontal: 16,
    borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.10)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.14)',
  },
  optionRight: { backgroundColor: 'rgba(52,211,153,0.18)', borderColor: GOOD },
  optionWrong: { backgroundColor: 'rgba(248,113,113,0.18)', borderColor: BAD },
  optionFaded: { opacity: 0.5 },
  optionText: { flex: 1, fontSize: 16, lineHeight: 22, fontWeight: '700', color: '#FFFFFF' },
  optionTextSmall: { fontSize: 13.5, lineHeight: 19, fontWeight: '600' },
  optionMono: { fontFamily: MONO, fontSize: 15 },
  explain: { fontSize: 14.5, lineHeight: 21, fontWeight: '500', color: '#C7CEE4' },
  link: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, marginTop: 14,
    paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)',
  },
  linkText: { fontSize: 13.5, fontWeight: '700', color: '#E6EAF7' },
  flip: {},
  flipFace: {
    ...StyleSheet.absoluteFillObject, borderRadius: 24, padding: 22, justifyContent: 'center', gap: 14,
    backgroundColor: 'rgba(255,255,255,0.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', backfaceVisibility: 'hidden',
  },
  flipBack: { backgroundColor: 'rgba(52,211,153,0.10)', borderColor: 'rgba(52,211,153,0.45)' },
  flipLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.4, color: '#AEB6D4' },
  flipDetail: { fontSize: 15.5, lineHeight: 23, fontWeight: '500', color: '#DDE2F3' },
  flipHint: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  flipHintText: { fontSize: 13, fontWeight: '600', color: '#AEB6D4' },
  answer: { fontSize: 19, lineHeight: 29, fontWeight: '600', color: '#FFFFFF' },
  answerSmall: { fontSize: 15.5, lineHeight: 24 },
  orderBuilt: { backgroundColor: 'rgba(5,7,16,0.72)', borderRadius: 14, padding: 14, minHeight: 64, gap: 2, justifyContent: 'center' },
  orderEmpty: { color: '#7C86A8', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  orderLine: { fontFamily: MONO, fontSize: 12.5, lineHeight: 19, color: '#A7F3D0' },
  orderLoose: { gap: 8 },
  chip: { paddingVertical: 11, paddingHorizontal: 14, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.10)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.14)' },
  chipWrong: { borderColor: BAD, backgroundColor: 'rgba(248,113,113,0.16)' },
  chipText: { fontFamily: MONO, fontSize: 12.5, color: '#FFFFFF' },
  matchRow: { flexDirection: 'row', gap: 10 },
  matchColumn: { flex: 1, gap: 10 },
  matchCell: {
    height: 96, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.10)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.14)',
  },
  matchPicked: { borderColor: '#FFFFFF', backgroundColor: 'rgba(255,255,255,0.20)' },
  matchText: { fontSize: 13, lineHeight: 17.5, fontWeight: '700', color: '#FFFFFF' },
  matchHint: { fontSize: 13.5, fontWeight: '600', color: '#AEB6D4', textAlign: 'center' },
  problemMeta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  problemNumber: { fontFamily: MONO, fontSize: 14, fontWeight: '700', color: '#AEB6D4' },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, borderWidth: 1.5 },
  pillText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  ghost: {
    flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 11, paddingHorizontal: 16,
    borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.22)',
  },
  ghostText: { fontSize: 14.5, fontWeight: '700', color: '#E6EAF7' },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, borderRadius: 16, backgroundColor: '#58CC02' },
  ctaText: { fontSize: 17, fontWeight: '800', color: '#0B0D18' },
});
