import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { colors, spacing, borderRadius, typography, wrapSafe } from '../theme';
import { Category } from '../types';
import { PatternArticle, ArticleBlock } from '../data/articles';
import { practiceIndex, PracticeItem, FREE_LIMIT } from '../data/practiceIndex';
import { useSubscriptionContext } from '../context/SubscriptionContext';
import { useStore } from '../store/useStore';
import { Badge, BulletRow, bulletTextStyle, Card, PressableCard, SectionLabel } from './ui';
import CodeBlock from './CodeBlock';
import PracticeProblemRow from './PracticeProblemRow';
import UpgradeModal from './UpgradeModal';

// The long-form article for a pattern, shown as the first tab of its topic.
// It is built from the same pieces as the other study tabs: paper cards,
// Learn's bullets and code block, Visualize's stat boxes, the quiz
// explanation panel, and the Practice list row for linked problems.

const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });

type StudyTab = 'learn' | 'visualize' | 'cards' | 'quiz';

const algorithmProblems: Record<string, PracticeItem> = Object.fromEntries(
  practiceIndex.filter((p) => p.route === 'Problem').map((p) => [p.id, p]),
);

// `code`, **bold**, or *italic*. An italic span must open and close against
// a word (so `n * k`, `*args` and `a*b*c` stay plain) and holds no code.
const INLINE = /(`[^`]+`|\*\*[^*]+\*\*|(?<![\w*])\*(?=[^\s*])[^*\n`]*?[^\s*`]\*(?![\w*]))/g;

/**
 * Renders `code`, **bold** and *italic* inside a run of prose. Code is set in
 * Menlo the way the problem sheet sets its examples, at the size of the
 * sentence around it, and a code span never breaks across lines at its own
 * spaces.
 */
export function RichText({ text, style, codeSize = 13 }: { text: string; style?: object; codeSize?: number }) {
  const parts = useMemo(() => text.split(INLINE).filter(Boolean), [text]);
  return (
    <Text style={style}>
      {parts.map((part, i) => {
        if (part.startsWith('`')) {
          return (
            <Text key={i} style={[styles.inlineCode, { fontSize: codeSize }]}>
              {/* No-break spaces, and a word joiner after each minus, keep a span on one line. */}
              {part.slice(1, -1).replace(/ /g, '\u00A0').replace(/-/g, '-\u2060')}
            </Text>
          );
        }
        if (part.startsWith('**')) return <Text key={i} style={styles.bold}>{part.slice(2, -2)}</Text>;
        if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) {
          return <Text key={i} style={styles.italic}>{part.slice(1, -1)}</Text>;
        }
        return part;
      })}
    </Text>
  );
}

interface Props {
  category: Category;
  article: PatternArticle;
  catColors: { color: string; dark: string };
  hasVisualize: boolean;
  /** Jump to one of the other study tabs. */
  onOpenTab: (tab: StudyTab) => void;
}

function Block({ block, catColors, title }: { block: ArticleBlock; catColors: { color: string; dark: string }; title: string }) {
  switch (block.type) {
    case 'p':
      return <RichText text={block.text} style={styles.body} />;
    case 'code':
      return (
        <View style={styles.inset}>
          <CodeBlock
            code={block.code}
            color={catColors.dark}
            label="Python"
            language="python"
            title={block.caption ? block.caption.replace(/[`*]/g, '') : title}
          />
          {!!block.caption && <RichText text={block.caption} style={styles.caption} codeSize={12} />}
        </View>
      );
    case 'steps':
      return (
        <View style={[styles.steps, styles.inset]}>
          {block.items.map((item, i) => (
            <View key={i} style={styles.stepRow}>
              <View style={styles.stepCircle}>
                <Text style={styles.stepNumber}>{i + 1}</Text>
              </View>
              <RichText text={item} style={styles.stepText} />
            </View>
          ))}
        </View>
      );
    case 'callout':
      return (
        <View
          style={[
            styles.callout,
            styles.inset,
            { backgroundColor: `${catColors.color}15`, borderColor: `${catColors.color}30` },
          ]}
        >
          <View style={styles.calloutHeader}>
            <Ionicons name="bulb-outline" size={18} color={catColors.color} />
            <Text style={styles.calloutTitle}>{block.title}</Text>
          </View>
          <RichText text={block.text} style={styles.calloutText} />
        </View>
      );
  }
}

export default function ArticleTab({ category, article, catColors, hasVisualize, onOpenTab }: Props) {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { isSubscribed } = useSubscriptionContext();
  const completed = useStore((s) => s.completedProblems);
  const toggleComplete = useStore((s) => s.toggleProblemComplete);
  const viewLearnSection = useStore((s) => s.viewLearnSection);
  const [upgrade, setUpgrade] = useState(false);

  const tint = `${catColors.color}15`;

  // Opening a topic has always counted its first lesson as seen (Learn does it
  // on mount), which is what gives the topic a sliver of progress on Home.
  // Keep that now that pattern topics open on the article instead.
  useEffect(() => {
    const first = category.learnContent[0];
    const seen = useStore.getState().getCategoryProgress(category.id).viewedLearnSectionIds ?? [];
    if (first && seen.length === 0) viewLearnSection(category.id, first.id || `${category.id}-section-0`);
  }, [category, viewLearnSection]);

  const openProblem = (p: PracticeItem) => {
    if (!isSubscribed && p.number > FREE_LIMIT) {
      setUpgrade(true);
      return;
    }
    // Opened inside the Study tab, so back returns here with the article as it was.
    navigation.navigate('Problem', { problemId: p.id });
  };

  const minutes = useMemo(() => {
    const words = JSON.stringify(article).split(/\s+/).length;
    return Math.max(3, Math.round(words / 210));
  }, [article]);

  const nextSteps: { tab: StudyTab; icon: keyof typeof Ionicons.glyphMap; title: string; detail: string }[] = [
    { tab: 'learn', icon: 'book-outline', title: 'Learn', detail: `${category.learnContent.length} sections` },
    ...(hasVisualize
      ? [{ tab: 'visualize' as const, icon: 'analytics-outline' as const, title: 'Visualize', detail: 'See it in action' }]
      : []),
    { tab: 'cards', icon: 'copy-outline', title: 'Cards', detail: `${category.flashcards.length} cards` },
    { tab: 'quiz', icon: 'bulb-outline', title: 'Quiz', detail: `${category.quizQuestions.length} questions` },
  ];

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing['3xl'] }}
        showsVerticalScrollIndicator={false}
      >
        {/* Overview */}
        <Animated.View entering={FadeInDown.delay(100)}>
          <Card padded style={styles.card}>
            <View style={styles.badgeRow}>
              <Badge icon="time-outline" label={`${minutes} min read`} />
              <Badge icon="logo-python" label="Python" />
            </View>
            <RichText text={article.intro} style={styles.body} />
            <View style={styles.statsRow}>
              <View style={[styles.statBox, { backgroundColor: tint }]}>
                <Text style={styles.statLabel}>Time</Text>
                <Text style={styles.statValue} numberOfLines={2}>{article.complexity.time}</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: tint }]}>
                <Text style={styles.statLabel}>Space</Text>
                <Text style={styles.statValue} numberOfLines={2}>{article.complexity.space}</Text>
              </View>
            </View>
            {!!article.complexity.note && <RichText text={article.complexity.note} style={styles.note} codeSize={12} />}
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150)}>
          <SectionLabel>WHEN TO USE IT</SectionLabel>
          <Card padded style={styles.card}>
            {article.whenToUse.map((signal, i) => (
              <BulletRow key={i} color={catColors.color} style={i === article.whenToUse.length - 1 && styles.last}>
                <RichText text={signal} style={styles.bulletText} />
              </BulletRow>
            ))}
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200)}>
          <SectionLabel>HOW IT WORKS</SectionLabel>
          <Card padded style={styles.card}>
            <View style={styles.flow}>
              {article.howItWorks.map((block, i) => (
                <Block key={i} block={block} catColors={catColors} title={category.name} />
              ))}
            </View>
          </Card>
        </Animated.View>

        <SectionLabel>VARIATIONS</SectionLabel>
        {article.variations.map((v, i) => {
          const problems = v.problems.map((id) => algorithmProblems[id]).filter(Boolean);
          return (
            <View key={i} style={[styles.variationGroup, i === article.variations.length - 1 && styles.variationGroupLast]}>
              <Card padded style={styles.variationCard}>
                <View style={styles.variationHead}>
                  <View style={[styles.numberTile, { backgroundColor: tint }]}>
                    <Text style={[styles.numberTileText, { color: catColors.color }]}>{i + 1}</Text>
                  </View>
                  {/* The last two words stay together, so a title never ends on one word alone. */}
                  <Text style={styles.variationName}>{v.name.replace(/ (\S+)$/, '\u00A0$1')}</Text>
                </View>
                <RichText text={v.idea} style={styles.body} />
                {!!v.code && (
                  <CodeBlock
                    code={v.code}
                    color={catColors.dark}
                    label="Python"
                    language="python"
                    title={v.name}
                    style={styles.variationCode}
                  />
                )}
              </Card>
              {problems.map((p) => (
                <PracticeProblemRow
                  key={p.id}
                  number={p.number}
                  title={p.title}
                  topic={p.topic}
                  difficulty={p.difficulty ?? 'Medium'}
                  locked={!isSubscribed && p.number > FREE_LIMIT}
                  complete={!!completed[p.key]}
                  onToggleComplete={() => toggleComplete(p.key)}
                  onPress={() => openProblem(p)}
                  titleLines={2}
                />
              ))}
            </View>
          );
        })}

        <SectionLabel>COMMON MISTAKES</SectionLabel>
        <Card padded style={styles.card}>
          {article.pitfalls.map((pitfall, i) => (
            <BulletRow key={i} color={colors.accent} style={i === article.pitfalls.length - 1 && styles.last}>
              <RichText text={pitfall} style={styles.bulletText} />
            </BulletRow>
          ))}
        </Card>

        <SectionLabel>KEEP STUDYING</SectionLabel>
        {nextSteps.map((step) => (
          <PressableCard
            key={step.tab}
            onPress={() => onOpenTab(step.tab)}
            style={styles.nextRow}
            accessibilityLabel={`${step.title}, ${step.detail}`}
          >
            <View style={[styles.numberTile, { backgroundColor: tint }]}>
              <Ionicons name={step.icon} size={18} color={catColors.color} />
            </View>
            <View style={styles.nextText}>
              <Text style={styles.nextTitle} numberOfLines={1}>{step.title}</Text>
              <Text style={styles.nextDetail}>{step.detail}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.inkLighter} />
          </PressableCard>
        ))}
      </ScrollView>
      <UpgradeModal visible={upgrade} onClose={() => setUpgrade(false)} categoryName={category.name} />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  // The paper card the other study tabs use: Card's white face, border, grey
  // lip and shadow, with the Category screen's larger radius.
  card: {
    borderRadius: borderRadius.xl,
    marginBottom: spacing.md,
  },
  last: {
    marginBottom: 0,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  // The one prose style for the whole article (Learn's content text).
  body: {
    ...typography.bodyMedium,
    color: colors.ink,
    lineHeight: wrapSafe(24),
  },
  // Learn's bullet text, with the wrap-safe line height.
  bulletText: {
    ...bulletTextStyle,
    lineHeight: wrapSafe(bulletTextStyle.lineHeight),
  },
  bold: {
    fontWeight: '800',
    color: colors.ink,
  },
  italic: {
    fontStyle: 'italic',
  },
  inlineCode: {
    fontFamily: MONO,
    fontWeight: 'normal',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  statBox: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  statLabel: {
    ...typography.labelSmall,
    color: colors.inkLight,
    marginBottom: spacing.xs,
  },
  statValue: {
    ...typography.labelLarge,
    lineHeight: wrapSafe(typography.labelLarge.lineHeight),
    fontFamily: MONO,
    color: colors.ink,
    textAlign: 'center',
  },
  note: {
    ...typography.bodySmall,
    lineHeight: wrapSafe(typography.bodySmall.lineHeight),
    color: colors.inkLight,
    marginTop: spacing.md,
  },
  flow: {
    gap: spacing.md,
  },
  // Code, steps and callouts sit a little further from the prose around them.
  inset: {
    marginVertical: spacing.xs,
  },
  caption: {
    ...typography.bodySmall,
    lineHeight: wrapSafe(typography.bodySmall.lineHeight),
    color: colors.inkLight,
    marginTop: spacing.sm,
  },
  steps: {
    gap: spacing.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: {
    ...typography.labelMedium,
    color: colors.inkLight,
  },
  stepText: {
    ...typography.bodyMedium,
    color: colors.ink,
    lineHeight: wrapSafe(22),
    flex: 1,
    paddingTop: 3,
  },
  // The quiz explanation panel, in the topic colour.
  callout: {
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    padding: spacing.md,
  },
  calloutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  calloutTitle: {
    ...typography.labelLarge,
    lineHeight: wrapSafe(typography.labelLarge.lineHeight),
    color: colors.ink,
    flex: 1,
  },
  calloutText: {
    ...typography.bodyMedium,
    color: colors.ink,
    lineHeight: wrapSafe(22),
  },
  variationGroup: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  variationGroupLast: {
    marginBottom: spacing.md,
  },
  variationCard: {
    borderRadius: borderRadius.xl,
  },
  variationHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  // Learn's section number tile.
  numberTile: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberTileText: {
    ...typography.labelLarge,
    fontWeight: '700',
  },
  // Learn's section-row title.
  variationName: {
    ...typography.labelLarge,
    lineHeight: wrapSafe(typography.labelLarge.lineHeight),
    color: colors.ink,
    flex: 1,
  },
  variationCode: {
    marginTop: spacing.md,
  },
  nextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.xl,
    marginBottom: spacing.md,
  },
  nextText: {
    flex: 1,
  },
  nextTitle: {
    ...typography.labelLarge,
    color: colors.ink,
  },
  nextDetail: {
    ...typography.bodySmall,
    color: colors.inkLight,
    marginTop: 2,
  },
});
