import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import Animated, {
  FadeInDown,
  FadeInRight,
  FadeOutLeft,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

import { colors, spacing, borderRadius, typography, categoryColors, shadows } from '../theme';
import { useDemoAction } from '../dev/demo';
import { getCategoryBySlug, categoryHasVisualizations } from '../data/allCategories';
import { TabStackParamList } from '../navigation';
import CardsTab from '../components/CardsTab';
import QuizTab from '../components/QuizTab';
import VisualizeTab from '../components/VisualizeTab';
import LearnTab from '../components/LearnTab';
import ArticleTab from '../components/ArticleTab';
import { articleFor } from '../data/articles';
import UpgradeModal from '../components/UpgradeModal';
import { useSubscriptionContext } from '../context/SubscriptionContext';

const { width } = Dimensions.get('window');

// Inner padding of the segmented control; shared by the container style and
// the sliding-pill geometry so the indicator lines up with each tab.
const TAB_BAR_PADDING = spacing.xs;

type CategoryRouteProp = RouteProp<TabStackParamList, 'Category'>;

const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
  'Layers': 'layers-outline',
  'GitCompare': 'git-compare-outline',
  'Rabbit': 'flash-outline',
  'GitMerge': 'git-merge-outline',
  'RefreshCw': 'refresh-outline',
  'Undo2': 'arrow-undo-outline',
  'Network': 'git-network-outline',
  'TreeDeciduous': 'leaf-outline',
  'Triangle': 'triangle-outline',
  'Boxes': 'cube-outline',
  'Search': 'search-outline',
  'Trophy': 'trophy-outline',
  'Combine': 'git-pull-request-outline',
  'GitGraph': 'git-branch-outline',
  'Server': 'server-outline',
  'Globe': 'globe-outline',
  'Smartphone': 'phone-portrait-outline',
  'TabletSmartphone': 'tablet-portrait-outline',
  'Code-slash': 'code-slash-outline',
  'GitBranch': 'git-branch-outline',
  'Archive': 'archive-outline',
  'BarChart': 'bar-chart-outline',
  // Direct Ionicons mappings for new categories
  'logo-apple': 'phone-portrait-outline',
  'logo-android': 'tablet-portrait-outline',
  'phone-portrait-outline': 'phone-portrait-outline',
  'code-outline': 'code-outline',
  'infinite-outline': 'infinite-outline',
  'layers-outline': 'layers-outline',
  'color-wand-outline': 'color-wand-outline',
  'git-branch-outline': 'git-branch-outline',
  'construct-outline': 'construct-outline',
  'cloud-download-outline': 'cloud-download-outline',
  'refresh-outline': 'refresh-outline',
  'code-slash-outline': 'code-slash-outline',
  'speedometer-outline': 'speedometer-outline',
  'server-outline': 'server-outline',
  'hardware-chip-outline': 'hardware-chip-outline',
  'flash-outline': 'flash-outline',
  'swap-horizontal-outline': 'swap-horizontal-outline',
  'chatbubbles-outline': 'chatbubbles-outline',
  'shield-checkmark-outline': 'shield-checkmark-outline',
  'git-merge-outline': 'git-merge-outline',
  'bar-chart-outline': 'bar-chart-outline',
  'analytics-outline': 'analytics-outline',
};

type TabType = 'article' | 'learn' | 'visualize' | 'cards' | 'quiz';

const baseTabs: { id: TabType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'learn', label: 'Learn', icon: 'book-outline' },
  { id: 'visualize', label: 'Visualize', icon: 'analytics-outline' },
  { id: 'cards', label: 'Cards', icon: 'copy-outline' },
  { id: 'quiz', label: 'Quiz', icon: 'bulb-outline' },
];
const articleTabMeta: (typeof baseTabs)[number] = { id: 'article', label: 'Article', icon: 'newspaper-outline' };

export default function CategoryScreen() {
  const navigation = useNavigation();
  const route = useRoute<CategoryRouteProp>();
  const { slug } = route.params;
  // Patterns with a long-form article open on it; the older tabs stay one tap away.
  const article = articleFor(slug);
  const [activeTab, setActiveTab] = useState<TabType>(article ? 'article' : 'learn');
  useDemoAction('category.tab', useCallback((t: TabType) => setActiveTab(t), []));
  const { isSubscribed } = useSubscriptionContext();
  const [upgradeModalVisible, setUpgradeModalVisible] = useState(false);

  const category = getCategoryBySlug(slug);
  const isLocked = category?.premium && !isSubscribed;

  // Show upgrade modal immediately if locked
  useEffect(() => {
    if (isLocked) {
      setUpgradeModalVisible(true);
    }
  }, [isLocked]);

  if (!category) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>Category not found</Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const catColors = categoryColors[category.id] || { color: colors.primary, dark: colors.primaryDark };
  const hasVisualizations = categoryHasVisualizations(category);
  const studyTabs = hasVisualizations ? baseTabs : baseTabs.filter(t => t.id !== 'visualize');
  const tabs = article ? [articleTabMeta, ...studyTabs] : studyTabs;
  // Five tabs only fit as text; four keep their icons.
  const compactTabs = tabs.length > 4;

  // Sliding selection pill. We measure the segmented control once it lays out,
  // split the inner width evenly across the tabs (they're all flex: 1), and
  // spring an absolutely-positioned indicator to the active segment so the
  // highlight glides between tabs instead of snapping.
  const activeIndex = Math.max(0, tabs.findIndex(t => t.id === activeTab));
  const [barSize, setBarSize] = useState({ width: 0, height: 0 });
  const segmentWidth = barSize.width > 0 ? (barSize.width - TAB_BAR_PADDING * 2) / tabs.length : 0;
  const pillHeight = barSize.height > 0 ? barSize.height - TAB_BAR_PADDING * 2 : 0;
  const indicatorX = useSharedValue(0);

  useEffect(() => {
    indicatorX.value = withSpring(activeIndex * segmentWidth, {
      damping: 20,
      stiffness: 200,
      mass: 0.7,
    });
  }, [activeIndex, segmentWidth, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      {article ? (
        <View style={styles.compactHeader}>
          <TouchableOpacity style={styles.compactBack} onPress={() => navigation.goBack()} hitSlop={10} accessibilityLabel="Back">
            <Ionicons name="arrow-back" size={24} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.compactTitle} numberOfLines={1}>{category.name}</Text>
          <View style={styles.compactBack} />
        </View>
      ) : (
      <Animated.View entering={FadeInDown.delay(100)} style={styles.header}>
        <TouchableOpacity
          style={styles.backArrow}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.ink} />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <View style={[styles.categoryIcon, { backgroundColor: `${catColors.color}20` }]}>
            <Ionicons
              name={iconMap[category.icon] || 'help-outline'}
              size={32}
              color={catColors.color}
            />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.categoryName}>{category.name}</Text>
            <Text style={styles.categoryDescription}>
              {category.description}
            </Text>
          </View>
        </View>
      </Animated.View>
      )}

      {/* Tabs */}
      <Animated.View
        entering={FadeInDown.delay(article ? 0 : 200)}
        style={[styles.tabsContainer, article && styles.tabsContainerCompact]}
        onLayout={(e) =>
          setBarSize({
            width: e.nativeEvent.layout.width,
            height: e.nativeEvent.layout.height,
          })
        }
      >
        {segmentWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.tabIndicator,
              {
                width: segmentWidth,
                height: pillHeight,
                borderColor: catColors.color,
              },
              indicatorStyle,
            ]}
          />
        )}
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, compactTabs && styles.tabCompact]}
            onPress={() => setActiveTab(tab.id)}
          >
            {!compactTabs && (
              <Ionicons
                name={tab.icon}
                size={20}
                color={activeTab === tab.id ? catColors.color : colors.inkLight}
              />
            )}
            <Text
              style={[
                styles.tabText,
                compactTabs && styles.tabTextCompact,
                activeTab === tab.id && { color: catColors.color },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </Animated.View>

      {/* Tab Content */}
      <View style={styles.tabContent}>
        {activeTab === 'article' && article && (
          <ArticleTab
            category={category}
            article={article}
            catColors={catColors}
            icon={iconMap[category.icon] || 'help-outline'}
            hasVisualize={hasVisualizations}
            onOpenTab={setActiveTab}
          />
        )}
        {activeTab === 'learn' && <LearnTab category={category} catColors={catColors} />}
        {activeTab === 'visualize' && <VisualizeTab category={category} catColors={catColors} />}
        {activeTab === 'cards' && <CardsTab category={category} catColors={catColors} />}
        {activeTab === 'quiz' && <QuizTab category={category} catColors={catColors} />}
      </View>

      {/* Upgrade Modal for locked content */}
      <UpgradeModal
        visible={upgradeModalVisible}
        onClose={() => {
          setUpgradeModalVisible(false);
          // If still locked after closing modal, go back
          if (isLocked) {
            navigation.goBack();
          }
        }}
        categoryName={category.name}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundText: {
    ...typography.headlineMedium,
    color: colors.ink,
    marginBottom: spacing.lg,
  },
  backButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.lg,
    ...shadows.button(colors.primaryDark),
  },
  backButtonText: {
    ...typography.labelLarge,
    color: colors.white,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  compactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  compactBack: {
    width: 32,
  },
  compactTitle: {
    flex: 1,
    textAlign: 'center',
    ...typography.headlineSmall,
    color: colors.ink,
  },
  tabsContainerCompact: {
    marginBottom: spacing.sm,
  },
  tabCompact: {
    paddingVertical: 9,
  },
  tabTextCompact: {
    fontSize: 13,
  },
  backArrow: {
    marginBottom: spacing.md,
  },
  headerContent: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  categoryIcon: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  categoryName: {
    ...typography.displaySmall,
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  categoryDescription: {
    ...typography.bodyMedium,
    color: colors.inkLight,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    backgroundColor: colors.border,
    borderRadius: borderRadius.xl,
    padding: TAB_BAR_PADDING,
    marginBottom: spacing.lg,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
  },
  tabIndicator: {
    position: 'absolute',
    left: TAB_BAR_PADDING,
    top: TAB_BAR_PADDING,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  tabText: {
    ...typography.labelMedium,
    color: colors.inkLight,
  },
  tabContent: {
    flex: 1,
  },
});
