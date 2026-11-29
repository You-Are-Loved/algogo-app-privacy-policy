import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, NativeScrollEvent, NativeSyntheticEvent, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { colors, spacing, borderRadius, difficultyColors } from '../theme';
import { Category } from '../types';
import { PatternArticle, ArticleBlock } from '../data/articles';
import { practiceIndex, PracticeItem } from '../data/practiceIndex';
import { useSubscriptionContext } from '../context/SubscriptionContext';
import { useStore } from '../store/useStore';
import UpgradeModal from './UpgradeModal';

const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });
/** Free accounts can open the first problems of each practice category (matches PracticeScreen). */
const FREE_LIMIT = 2;

const algorithmProblems: Record<string, PracticeItem> = Object.fromEntries(
  practiceIndex.filter((p) => p.route === 'Problem').map((p) => [p.id, p]),
);

/**
 * Category colours are pastel, fine as fills but unreadable as text on a pale
 * page. This keeps the hue and pulls lightness down until it reads.
 */
export function readable(hex: string): string {
  const v = parseInt(hex.slice(1), 16);
  const r = ((v >> 16) & 255) / 255, g = ((v >> 8) & 255) / 255, b = (v & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0;
  const d = max - min;
  if (d > 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  const l = Math.min((max + min) / 2, 0.4);
  const sat = Math.max(d === 0 ? 0 : d / (1 - Math.abs(max + min - 1)), 0.62);
  const c = (1 - Math.abs(2 * l - 1)) * sat;
  const x = c * (1 - Math.abs((((h % 6) + 6) % 6) % 2 - 1));
  const m = l - c / 2;
  const hh = ((h % 6) + 6) % 6;
  const [r1, g1, b1] = hh < 1 ? [c, x, 0] : hh < 2 ? [x, c, 0] : hh < 3 ? [0, c, x] : hh < 4 ? [0, x, c] : hh < 5 ? [x, 0, c] : [c, 0, x];
  const to = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${to(r1)}${to(g1)}${to(b1)}`;
}

// ------------------------------------------------------------ rich text

/** Renders `code` and **bold** inside a run of prose. */
export function RichText({ text, style, codeColor, codeStyle, boldStyle, numberOfLines }: { text: string; style?: object; codeColor?: string; codeStyle?: object; boldStyle?: object; numberOfLines?: number }) {
  const parts = useMemo(() => text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean), [text]);
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {parts.map((part, i) => {
        if (part.startsWith('`')) {
          return (
            <Text key={i} style={[styles.inlineCode, codeColor ? { color: codeColor } : null, codeStyle]}>
              {part.slice(1, -1)}
            </Text>
          );
        }
        if (part.startsWith('**')) return <Text key={i} style={[styles.bold, boldStyle]}>{part.slice(2, -2)}</Text>;
        return part;
      })}
    </Text>
  );
}

// ------------------------------------------------------------ python highlighting

const PY_KEYWORDS = new Set([
  'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'is', 'None', 'True', 'False',
  'import', 'from', 'as', 'class', 'break', 'continue', 'pass', 'lambda', 'with', 'yield', 'nonlocal', 'global', 'del',
]);
const PY_BUILTINS = new Set([
  'len', 'range', 'max', 'min', 'sum', 'enumerate', 'sorted', 'list', 'dict', 'set', 'int', 'float', 'str', 'abs', 'zip',
  'reversed', 'any', 'all', 'map', 'print', 'tuple', 'bool', 'divmod',
]);
const TOKEN = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+|.)/gm;

function PythonLine({ line }: { line: string }) {
  const out: React.ReactNode[] = [];
  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  let i = 0;
  let afterDef = false;
  while ((m = TOKEN.exec(line))) {
    const [, comment, str, num, word, other] = m;
    if (comment) out.push(<Text key={i++} style={styles.pyComment}>{comment}</Text>);
    else if (str) out.push(<Text key={i++} style={styles.pyString}>{str}</Text>);
    else if (num) out.push(<Text key={i++} style={styles.pyNumber}>{num}</Text>);
    else if (word) {
      if (afterDef) { out.push(<Text key={i++} style={styles.pyFunction}>{word}</Text>); afterDef = false; }
      else if (PY_KEYWORDS.has(word)) { out.push(<Text key={i++} style={styles.pyKeyword}>{word}</Text>); afterDef = word === 'def' || word === 'class'; }
      else if (PY_BUILTINS.has(word)) out.push(<Text key={i++} style={styles.pyBuiltin}>{word}</Text>);
      else out.push(word);
    } else out.push(other);
    if (m.index === TOKEN.lastIndex) TOKEN.lastIndex++;
  }
  return <>{out}</>;
}

export function PythonBlock({ code, caption }: { code: string; caption?: string }) {
  const lines = code.replace(/\s+$/, '').split('\n');
  return (
    <View style={styles.codeCard}>
      <View style={styles.codeBar}>
        <View style={[styles.codeLight, { backgroundColor: '#FF5F57' }]} />
        <View style={[styles.codeLight, { backgroundColor: '#FEBC2E' }]} />
        <View style={[styles.codeLight, { backgroundColor: '#28C840' }]} />
        <Text style={styles.codeLang}>python</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.codeScroll}>
        <View style={styles.codeGutter}>
          {lines.map((_, i) => <Text key={i} style={styles.codeLineNo}>{i + 1}</Text>)}
        </View>
        <Text style={styles.code}>
          {lines.map((line, i) => (
            <Text key={i}>
              <PythonLine line={line} />
              {i < lines.length - 1 ? '\n' : ''}
            </Text>
          ))}
        </Text>
      </ScrollView>
      {!!caption && <RichText text={caption} style={styles.codeCaption} codeColor="#C9D1F0" />}
    </View>
  );
}

// ------------------------------------------------------------ article

interface Props {
  category: Category;
  article: PatternArticle;
  catColors: { color: string; dark: string };
  icon: keyof typeof Ionicons.glyphMap;
  /** Jump to one of the other study tabs. */
  onOpenTab: (tab: 'learn' | 'visualize' | 'cards' | 'quiz') => void;
  hasVisualize: boolean;
}

function Block({ block, accent }: { block: ArticleBlock; accent: string }) {
  switch (block.type) {
    case 'p':
      return <RichText text={block.text} style={styles.body} />;
    case 'code':
      return <PythonBlock code={block.code} caption={block.caption} />;
    case 'steps':
      return (
        <View style={styles.steps}>
          {block.items.map((item, i) => (
            <View key={i} style={styles.stepRow}>
              <View style={styles.stepRail}>
                <View style={[styles.stepNumber, { backgroundColor: `${accent}22` }]}>
                  <Text style={[styles.stepNumberText, { color: accent }]}>{i + 1}</Text>
                </View>
                {i < block.items.length - 1 && <View style={[styles.stepLine, { backgroundColor: `${accent}30` }]} />}
              </View>
              <RichText text={item} style={styles.stepText} />
            </View>
          ))}
        </View>
      );
    case 'callout':
      return (
        <View style={[styles.callout, { backgroundColor: `${accent}12`, borderLeftColor: accent }]}>
          <Text style={[styles.calloutTitle, { color: accent }]}>{block.title}</Text>
          <RichText text={block.text} style={styles.calloutText} />
        </View>
      );
  }
}

function SectionTitle({ kicker, title, accent }: { kicker: string; title: string; accent: string }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={[styles.kicker, { color: accent }]}>{kicker}</Text>
      <Text style={styles.h2}>{title}</Text>
    </View>
  );
}

export default function ArticleTab({ category, article, catColors, icon, onOpenTab, hasVisualize }: Props) {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { isSubscribed } = useSubscriptionContext();
  const completed = useStore((s) => s.completedProblems);
  const [upgrade, setUpgrade] = useState(false);
  const [progress, setProgress] = useState(0);
  // `glow` is the raw category colour, used for soft fills; `accent` is its
  // readable version for text and icons on the page.
  const glow = catColors.color;
  const accent = useMemo(() => readable(catColors.color), [catColors.color]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const max = Math.max(1, contentSize.height - layoutMeasurement.height);
    setProgress(Math.max(0, Math.min(1, contentOffset.y / max)));
  };

  const openProblem = (p: PracticeItem) => {
    if (!isSubscribed && p.number > FREE_LIMIT) { setUpgrade(true); return; }
    navigation.navigate('PracticeTab', { screen: 'Problem', params: { problemId: p.id }, initial: false });
  };

  const minutes = useMemo(() => {
    const words = JSON.stringify(article).split(/\s+/).length;
    return Math.max(3, Math.round(words / 210));
  }, [article]);

  return (
    <View style={styles.root}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: accent }]} />
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={48}
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing['4xl'] }}
      >
        {/* Hero */}
        <LinearGradient colors={[`${glow}3D`, `${glow}00`]} style={styles.hero}>
          <Animated.View entering={FadeInDown.duration(380)}>
            <View style={styles.heroTop}>
              <View style={[styles.heroIcon, { backgroundColor: accent }]}>
                <Ionicons name={icon} size={26} color="#fff" />
              </View>
              <View style={styles.heroMeta}>
                <Text style={[styles.kicker, { color: accent }]}>PATTERN</Text>
                <Text style={styles.metaText}>{minutes} min read · Python</Text>
              </View>
            </View>
            <Text style={styles.h1}>{category.name}</Text>
            <Text style={styles.tagline}>{article.tagline}</Text>
          </Animated.View>
        </LinearGradient>

        <View style={styles.column}>
          <RichText text={article.intro} style={styles.lead} />

          <View style={styles.complexityRow}>
            <View style={styles.pill}>
              <Ionicons name="time-outline" size={15} color={colors.inkLight} />
              <Text style={styles.pillLabel}>Time</Text>
              <Text style={styles.pillValue}>{article.complexity.time}</Text>
            </View>
            <View style={styles.pill}>
              <Ionicons name="albums-outline" size={15} color={colors.inkLight} />
              <Text style={styles.pillLabel}>Space</Text>
              <Text style={styles.pillValue}>{article.complexity.space}</Text>
            </View>
          </View>
          {!!article.complexity.note && <RichText text={article.complexity.note} style={styles.note} />}

          <SectionTitle kicker="RECOGNISE IT" title="When to reach for it" accent={accent} />
          <View style={styles.card}>
            {article.whenToUse.map((signal, i) => (
              <View key={i} style={[styles.signalRow, i > 0 && styles.signalDivider]}>
                <Ionicons name="checkmark-circle" size={20} color={accent} style={styles.signalIcon} />
                <RichText text={signal} style={styles.signalText} />
              </View>
            ))}
          </View>

          <SectionTitle kicker="THE MECHANISM" title="How it works" accent={accent} />
          {article.howItWorks.map((block, i) => (
            <View key={i} style={styles.block}>
              <Block block={block} accent={accent} />
            </View>
          ))}

          <SectionTitle kicker="VARIATIONS" title="The forms it takes" accent={accent} />
          {article.variations.map((v, i) => {
            const problems = v.problems.map((id) => algorithmProblems[id]).filter(Boolean);
            return (
              <View key={i} style={styles.variation}>
                <View style={styles.variationHead}>
                  <View style={[styles.variationIndex, { backgroundColor: accent }]}>
                    <Text style={styles.variationIndexText}>{i + 1}</Text>
                  </View>
                  <Text style={styles.h3}>{v.name}</Text>
                </View>
                <RichText text={v.idea} style={styles.body} />
                {!!v.code && <View style={styles.variationCode}><PythonBlock code={v.code} /></View>}
                {problems.length > 0 && (
                  <View style={styles.problems}>
                    <Text style={styles.problemsLabel}>TRY IT</Text>
                    {problems.map((p) => {
                      const locked = !isSubscribed && p.number > FREE_LIMIT;
                      const done = !!completed[p.key];
                      return (
                        <TouchableOpacity key={p.id} style={styles.problem} onPress={() => openProblem(p)} activeOpacity={0.7}>
                          <View style={[styles.problemDot, { backgroundColor: difficultyColors[p.difficulty ?? 'Medium'] }]} />
                          <View style={styles.problemText}>
                            <Text style={styles.problemTitle} numberOfLines={1}>{p.title}</Text>
                            <Text style={styles.problemMeta}>#{p.number} · {p.difficulty}</Text>
                          </View>
                          <Ionicons
                            name={locked ? 'lock-closed' : done ? 'checkmark-circle' : 'chevron-forward'}
                            size={18}
                            color={done && !locked ? colors.primary : colors.inkLighter}
                          />
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}

          <SectionTitle kicker="WATCH OUT" title="Where it goes wrong" accent={accent} />
          <View style={styles.card}>
            {article.pitfalls.map((pitfall, i) => (
              <View key={i} style={[styles.signalRow, i > 0 && styles.signalDivider]}>
                <Ionicons name="warning" size={18} color={colors.accent} style={styles.signalIcon} />
                <RichText text={pitfall} style={styles.signalText} />
              </View>
            ))}
          </View>

          <SectionTitle kicker="KEEP GOING" title="Make it stick" accent={accent} />
          <View style={styles.nextRow}>
            <NextCard icon="copy-outline" label="Flashcards" detail={`${category.flashcards.length} cards`} onPress={() => onOpenTab('cards')} />
            <NextCard icon="bulb-outline" label="Quiz" detail={`${category.quizQuestions.length} questions`} onPress={() => onOpenTab('quiz')} />
          </View>
          <View style={styles.nextRow}>
            <NextCard icon="book-outline" label="Lessons" detail={`${category.learnContent.length} sections`} onPress={() => onOpenTab('learn')} />
            {hasVisualize && <NextCard icon="analytics-outline" label="Visualize" detail="step by step" onPress={() => onOpenTab('visualize')} />}
          </View>
        </View>
      </ScrollView>
      <UpgradeModal visible={upgrade} onClose={() => setUpgrade(false)} categoryName={category.name} />
    </View>
  );
}

function NextCard({ icon, label, detail, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; detail: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.nextCard} onPress={onPress} activeOpacity={0.75}>
      <Ionicons name={icon} size={22} color={colors.ink} />
      <View style={styles.problemText}>
        <Text style={styles.nextLabel}>{label}</Text>
        <Text style={styles.problemMeta}>{detail}</Text>
      </View>
      <Ionicons name="arrow-forward" size={16} color={colors.inkLighter} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  progressTrack: { height: 3, backgroundColor: colors.border },
  progressFill: { height: 3, borderTopRightRadius: 2, borderBottomRightRadius: 2 },
  hero: { paddingHorizontal: spacing.xl, paddingTop: spacing['2xl'], paddingBottom: spacing.xl },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  heroIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  heroMeta: { gap: 2 },
  metaText: { fontSize: 13, fontWeight: '600', color: colors.inkLight },
  kicker: { fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  h1: { fontSize: 34, lineHeight: 39, fontWeight: '800', letterSpacing: -0.9, color: '#111827' },
  tagline: { fontSize: 18, lineHeight: 26, fontWeight: '600', color: colors.inkLight, marginTop: spacing.sm },
  column: { paddingHorizontal: spacing.xl, maxWidth: 720, width: '100%', alignSelf: 'center' },
  lead: { fontSize: 18, lineHeight: 29, fontWeight: '500', color: '#1F2937' },
  body: { fontSize: 16.5, lineHeight: 27, fontWeight: '400', color: '#30363F' },
  bold: { fontWeight: '700', color: '#111827' },
  inlineCode: { fontFamily: MONO, fontSize: 14, color: '#7A2E8C', backgroundColor: '#F1E9F5' },
  note: { fontSize: 14, lineHeight: 21, color: colors.inkLight, marginTop: spacing.md, fontWeight: '500' },
  complexityRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
  pill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 11, paddingHorizontal: spacing.md,
    backgroundColor: colors.card, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border,
  },
  pillLabel: { fontSize: 13, fontWeight: '600', color: colors.inkLight },
  pillValue: { fontFamily: MONO, fontSize: 13, fontWeight: '700', color: '#111827', marginLeft: 'auto', flexShrink: 1 },
  sectionTitle: { marginTop: spacing['4xl'], marginBottom: spacing.lg },
  h2: { fontSize: 25, lineHeight: 31, fontWeight: '800', letterSpacing: -0.5, color: '#111827', marginTop: 4 },
  h3: { flex: 1, fontSize: 18, lineHeight: 24, fontWeight: '800', color: '#111827', letterSpacing: -0.2 },
  card: { backgroundColor: colors.card, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.lg },
  signalRow: { flexDirection: 'row', paddingVertical: spacing.lg },
  signalDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderDark },
  signalIcon: { marginRight: spacing.md, marginTop: 2 },
  signalText: { flex: 1, fontSize: 15.5, lineHeight: 24, color: '#30363F', fontWeight: '500' },
  block: { marginBottom: spacing.xl },
  steps: { gap: 0 },
  stepRow: { flexDirection: 'row' },
  stepRail: { alignItems: 'center', marginRight: spacing.md },
  stepNumber: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { fontSize: 13, fontWeight: '800' },
  stepLine: { width: 2, flex: 1, marginVertical: 3, borderRadius: 1 },
  stepText: { flex: 1, fontSize: 15.5, lineHeight: 24, color: '#30363F', paddingBottom: spacing.lg, paddingTop: 2 },
  callout: { borderLeftWidth: 4, borderRadius: borderRadius.md, padding: spacing.lg },
  calloutTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 },
  calloutText: { fontSize: 15.5, lineHeight: 24, color: '#1F2937', fontWeight: '500' },
  codeCard: { backgroundColor: '#161927', borderRadius: borderRadius.lg, overflow: 'hidden' },
  codeBar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md, paddingVertical: 9, backgroundColor: '#1F2335' },
  codeLight: { width: 9, height: 9, borderRadius: 5 },
  codeLang: { marginLeft: 'auto', color: '#7C86A8', fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  codeScroll: { paddingVertical: spacing.md, paddingRight: spacing.lg },
  codeGutter: { paddingLeft: spacing.md, paddingRight: spacing.sm, alignItems: 'flex-end' },
  codeLineNo: { fontFamily: MONO, fontSize: 12.5, lineHeight: 20, color: '#4B5375' },
  code: { fontFamily: MONO, fontSize: 12.5, lineHeight: 20, color: '#DCE1F5' },
  codeCaption: { color: '#9AA3C4', fontSize: 13, lineHeight: 19, paddingHorizontal: spacing.md, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.10)' },
  pyKeyword: { color: '#C792EA' },
  pyBuiltin: { color: '#82AAFF' },
  pyFunction: { color: '#FFCB6B' },
  pyString: { color: '#C3E88D' },
  pyNumber: { color: '#F78C6C' },
  pyComment: { color: '#6C7A9C', fontStyle: 'italic' },
  variation: { backgroundColor: colors.card, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.lg },
  variationHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  variationIndex: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  variationIndexText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  variationCode: { marginTop: spacing.md },
  problems: { marginTop: spacing.lg },
  problemsLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2, color: colors.inkLighter, marginBottom: 6 },
  problem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 11, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderDark },
  problemDot: { width: 9, height: 9, borderRadius: 5 },
  problemText: { flex: 1 },
  problemTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  problemMeta: { fontSize: 12.5, fontWeight: '600', color: colors.inkLight, marginTop: 1 },
  nextRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  nextCard: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg,
    backgroundColor: colors.card, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, borderBottomWidth: 3,
  },
  nextLabel: { fontSize: 15, fontWeight: '800', color: '#111827' },
});
