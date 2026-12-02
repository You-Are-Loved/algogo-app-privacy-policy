// The Feed tab: one paper card per page on the light page, swiped up one at a
// time and dealt without end by the offline generator for the role the user
// picked. The header row (role chip, streak, today) floats above the pages.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, useWindowDimensions, ScrollView, ListViewToken } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing, FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';

import { colors, spacing, borderRadius, typography, shadows, wrapSafe } from '../theme';
import { TAB_BAR_CLEARANCE, tabBarTop } from '../components/AnimatedTabBar';
import UpgradeModal from '../components/UpgradeModal';
import { PressableCard } from '../components/ui';
import { useSubscriptionContext } from '../context/SubscriptionContext';
import { FREE_LIMIT } from '../data/practiceIndex';
import { useStore } from '../store/useStore';
import { useFeedStore, useFeedHydrated } from '../store/useFeedStore';
import { useDemoAction } from '../dev/demo';
import { FeedCard } from '../feed/cards';
import { CardRoom } from '../feed/fit';
import { FeedGenerator, FeedItem, FeedLink } from '../feed/generator';
import { ROLES, RoleId, roleById } from '../feed/roles';

const BATCH = 12;
/** Height of the header row: the role chip is a full 44pt touch target. */
const HEADER_HEIGHT = 44;
/** Strip between a card and the tab bar; on the first card it holds the "Swipe up" hint. */
const NUDGE_RAIL = 30;
/** Phones shorter than this (iPhone SE) give the card a little more of the screen. */
const SHORT_SCREEN = 700;

export default function FeedScreen() {
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const focused = useIsFocused();
  const { isSubscribed } = useSubscriptionContext();
  const roleId = useFeedStore((s) => s.role);
  const streak = useFeedStore((s) => s.streak);
  const today = useFeedStore((s) => s.today);
  const day = useFeedStore((s) => s.day);
  const setRole = useFeedStore((s) => s.setRole);
  const markSeen = useFeedStore((s) => s.markSeen);
  const record = useFeedStore((s) => s.record);
  const addXP = useStore((s) => s.addXP);
  const updateStreak = useStore((s) => s.updateStreak);
  const role = roleById(roleId);
  const hydrated = useFeedHydrated();

  const [picking, setPicking] = useState(false);
  const [upgrade, setUpgrade] = useState(false);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [active, setActive] = useState(0);
  // A page is exactly the screen's own height, measured rather than assumed so
  // paging lines up even if the scene is not quite the window's height.
  const [pageH, setPageH] = useState(windowHeight);
  const generator = useRef<FeedGenerator | null>(null);
  const list = useRef<FlatList<FeedItem>>(null);
  const furthest = useRef(-1);

  // Each page leaves room for the floating header above and the floating tab
  // bar below; the card is centred in what is left.
  const short = windowHeight < SHORT_SCREEN;
  const rail = short ? 24 : NUDGE_RAIL;
  const padTop = insets.top + spacing.sm + HEADER_HEIGHT + (short ? spacing.sm : spacing.md);
  const padBottom = tabBarTop(insets.bottom) + rail;
  // The space a card gets (FeedCard works it out the same way). The generator
  // deals cards that fit it, so long ones come shorter on small phones.
  const room = useMemo<CardRoom>(
    () => ({ width: windowWidth, maxHeight: Math.max(200, pageH - padTop - padBottom) }),
    [windowWidth, pageH, padTop, padBottom],
  );
  const roomRef = useRef(room);
  roomRef.current = room;
  useEffect(() => { generator.current?.setRoom(room); }, [room]);

  // A new role (or a new subscription state) starts a new feed from the top.
  useEffect(() => {
    if (!role) return;
    generator.current = new FeedGenerator(role, isSubscribed, useFeedStore.getState().seen, roomRef.current);
    furthest.current = -1;
    setActive(0);
    setItems(generator.current.next(BATCH));
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [role, isSubscribed]);

  const more = useCallback(() => {
    if (generator.current) setItems((prev) => [...prev, ...generator.current!.next(BATCH)]);
  }, []);

  const onViewable = useRef(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const index = viewableItems[0]?.index;
    if (index != null) setActive(index);
  }).current;

  useEffect(() => {
    const shown = items[active];
    if (!shown || active <= furthest.current) return;
    furthest.current = active;
    if (active > 0) Haptics.selectionAsync().catch(() => {});
    if (shown.kind !== 'upsell') markSeen(shown.key);
  }, [active, items, markSeen]);

  const onAnswer = useCallback((correct: boolean) => {
    record(correct);
    addXP(correct ? 5 : 1);
    updateStreak();
    Haptics.notificationAsync(correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
  }, [record, addXP, updateStreak]);

  const onLink = useCallback((link: FeedLink) => {
    if (link.type === 'study') {
      navigation.navigate('StudyTab', { screen: 'Category', params: { slug: link.slug }, initial: false });
      return;
    }
    if (!isSubscribed && link.number > FREE_LIMIT) { setUpgrade(true); return; }
    navigation.navigate('PracticeTab', { screen: link.route, params: { problemId: link.id }, initial: false });
  }, [navigation, isSubscribed]);
  const onUpgrade = useCallback(() => setUpgrade(true), []);

  const chooseRole = useCallback((id: RoleId) => {
    if (id !== useFeedStore.getState().role) {
      // A new role deals a new feed: drop the old cards now, so they never
      // show for a frame before the new ones arrive.
      setItems([]);
      setActive(0);
    }
    setRole(id);
    setPicking(false);
  }, [setRole]);

  useDemoAction('feed.role', chooseRole);
  useDemoAction('feed.go', useCallback((n: number) => list.current?.scrollToOffset({ offset: Number(n) * pageH, animated: false }), [pageH]));
  useDemoAction('feed.kind', useCallback((kind: string) => {
    // Jump to the next card of a given kind, dealing more until one turns up.
    setItems((prev) => {
      let all = prev;
      for (let round = 0; round < 12; round++) {
        const at = all.findIndex((it, i) => i > active && (it.kind === kind || (it.kind === 'choice' && it.kicker === kind)));
        if (at >= 0) { setTimeout(() => list.current?.scrollToOffset({ offset: at * pageH, animated: false }), 60); return all; }
        if (!generator.current) break;
        all = [...all, ...generator.current.next(BATCH)];
      }
      return all;
    });
  }, [active, pageH]));

  const renderItem = useCallback(({ item, index }: { item: FeedItem; index: number }) => (
    <FeedCard
      item={item}
      height={pageH}
      padTop={padTop}
      padBottom={padBottom}
      active={index === active}
      onAnswer={onAnswer}
      onLink={onLink}
      onUpgrade={onUpgrade}
      linkLocked={item.link?.type === 'problem' && !isSubscribed && item.link.number > FREE_LIMIT}
    />
  ), [pageH, padTop, padBottom, active, onAnswer, onLink, onUpgrade, isSubscribed]);

  if (!hydrated) return <View style={styles.root} />;

  const todayCount = day === new Date().toDateString() ? today : 0;
  // The picker opens over the feed rather than in place of it, so the list
  // keeps its place and its answered cards when the picker closes unchanged.
  const showPicker = !role || picking;

  return (
    <View
      style={styles.root}
      onLayout={(e) => {
        const h = Math.round(e.nativeEvent.layout.height);
        if (h > 0 && h !== pageH) setPageH(h);
      }}
    >
      {focused && <StatusBar style="dark" />}
      {role && (
        <View
          style={StyleSheet.absoluteFill}
          // Hidden from screen readers while the picker covers it.
          accessibilityElementsHidden={showPicker}
          importantForAccessibility={showPicker ? 'no-hide-descendants' : 'auto'}
        >
          <FlatList
            ref={list}
            data={items}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            extraData={active}
            pagingEnabled
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            scrollsToTop={false}
            contentInsetAdjustmentBehavior="never"
            getItemLayout={(_, index) => ({ length: pageH, offset: pageH * index, index })}
            onViewableItemsChanged={onViewable}
            viewabilityConfig={{ itemVisiblePercentThreshold: 55 }}
            initialNumToRender={2}
            maxToRenderPerBatch={2}
            windowSize={3}
            onEndReached={more}
            onEndReachedThreshold={3}
            keyboardShouldPersistTaps="handled"
          />

          <View style={[styles.header, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
            <Pressable
              style={({ pressed }) => [styles.roleChip, pressed && styles.roleChipPressed]}
              onPress={() => setPicking(true)}
              accessibilityRole="button"
              accessibilityLabel={`Studying for: ${role.label}. Change`}
            >
              <Ionicons name={role.icon} size={17} color={role.color} />
              <Text style={styles.roleText} numberOfLines={1}>{role.label}</Text>
              <Ionicons name="chevron-down" size={15} color={colors.inkLight} />
            </Pressable>
            <View style={styles.stats}>
              <View style={styles.stat} accessible accessibilityLabel={`${streak} right in a row`}>
                <Ionicons name="flame" size={16} color={streak > 0 ? colors.accent : colors.inkLighter} />
                <Text style={styles.statText}>{streak}</Text>
              </View>
              <View style={styles.stat} accessible accessibilityLabel={`${todayCount} cards today`}>
                <Ionicons name="albums" size={15} color={colors.secondary} />
                <Text style={styles.statText}>{todayCount}</Text>
              </View>
            </View>
          </View>

          {active === 0 && items.length > 1 && !showPicker && <SwipeHint bottom={tabBarTop(insets.bottom)} height={rail} />}
        </View>
      )}

      {showPicker && (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(160)}
          style={[StyleSheet.absoluteFill, styles.root]}
          accessibilityViewIsModal
        >
          <RolePicker
            current={roleId}
            topInset={insets.top}
            onPick={(id) => { Haptics.selectionAsync().catch(() => {}); chooseRole(id); }}
            onClose={role ? () => setPicking(false) : undefined}
          />
        </Animated.View>
      )}

      <UpgradeModal visible={upgrade} onClose={() => setUpgrade(false)} categoryName="the full feed" />
    </View>
  );
}

/** A small bobbing "Swipe up" under the first card, until the user moves on. */
function SwipeHint({ bottom, height }: { bottom: number; height: number }) {
  const lift = useSharedValue(0);
  useEffect(() => {
    lift.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 520, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 520, easing: Easing.in(Easing.quad) }),
      ),
      -1,
    );
  }, [lift]);
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));
  return (
    <Animated.View
      entering={FadeIn.delay(900).duration(400)}
      style={[styles.nudge, { bottom, height }]}
      pointerEvents="none"
    >
      <Animated.View style={[styles.nudgeRow, bob]}>
        <Ionicons name="chevron-up" size={14} color={colors.inkLight} />
        <Text style={styles.nudgeText}>Swipe up for the next card</Text>
      </Animated.View>
    </Animated.View>
  );
}

function RolePicker({
  current, topInset, onPick, onClose,
}: { current: RoleId | null; topInset: number; onPick: (id: RoleId) => void; onClose?: () => void }) {
  return (
    <View style={styles.pickerRoot}>
      <ScrollView
        contentContainerStyle={[styles.picker, { paddingTop: topInset + spacing.lg, paddingBottom: TAB_BAR_CLEARANCE + spacing.lg }]}
        showsVerticalScrollIndicator={false}
      >
        {onClose && (
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.close, pressed && styles.roleChipPressed]}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Ionicons name="close" size={22} color={colors.ink} />
          </Pressable>
        )}
        <Animated.Text entering={FadeInDown.duration(320)} style={styles.pickTitle}>What are you studying for?</Animated.Text>
        <Animated.Text entering={FadeInDown.delay(60).duration(320)} style={styles.pickBody}>
          The feed deals quick questions, small games and problems for that role, one card at a time. It works offline and never runs out. You can change this whenever you like.
        </Animated.Text>
        {ROLES.map((r, i) => {
          const selected = current === r.id;
          return (
            <Animated.View key={r.id} entering={FadeInDown.delay(100 + i * 40).duration(320)}>
              <PressableCard
                onPress={() => onPick(r.id)}
                selected={selected}
                selectedColor={r.color}
                style={styles.role}
                accessibilityLabel={`${r.label}: ${r.blurb}${selected ? '. Current choice' : ''}`}
              >
                <View style={[styles.roleTile, { backgroundColor: `${r.color}20` }]}>
                  <Ionicons name={r.icon} size={24} color={r.color} />
                </View>
                <View style={styles.roleBody}>
                  <Text style={styles.roleLabel}>{r.label}</Text>
                  <Text style={styles.roleBlurb}>{r.blurb}</Text>
                </View>
                <Ionicons
                  name={selected ? 'checkmark-circle' : 'chevron-forward'}
                  size={selected ? 24 : 18}
                  color={selected ? r.color : colors.inkLighter}
                />
              </PressableCard>
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const pill = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  backgroundColor: colors.card,
  borderRadius: borderRadius.full,
  borderWidth: 1.5,
  borderColor: colors.border,
  ...shadows.sm,
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  pickerRoot: { flex: 1 },
  header: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    height: HEADER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  roleChip: {
    ...pill,
    flexShrink: 1,
    height: HEADER_HEIGHT,
    gap: spacing.sm,
    paddingHorizontal: spacing.md + 2,
  },
  roleChipPressed: {
    backgroundColor: colors.background,
  },
  roleText: {
    ...typography.labelLarge,
    color: colors.ink,
    flexShrink: 1,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  stat: {
    ...pill,
    height: 36,
    gap: spacing.xs + 1,
    paddingHorizontal: spacing.md,
  },
  statText: {
    ...typography.labelLarge,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  nudge: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nudgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  nudgeText: {
    ...typography.labelMedium,
    color: colors.inkLight,
  },
  picker: {
    paddingHorizontal: spacing.lg,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  close: {
    alignSelf: 'flex-end',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  pickTitle: {
    ...typography.screenTitle,
  },
  pickBody: {
    ...typography.bodyLarge,
    lineHeight: wrapSafe(24),
    color: colors.inkLight,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  role: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: borderRadius.xl,
  },
  roleTile: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleBody: { flex: 1 },
  roleLabel: {
    ...typography.headlineSmall,
    color: colors.ink,
  },
  roleBlurb: {
    ...typography.bodySmall,
    lineHeight: wrapSafe(16),
    color: colors.inkLight,
    marginTop: 2,
  },
});
