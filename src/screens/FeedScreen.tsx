import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, useWindowDimensions, ScrollView, ViewToken } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { TAB_BAR_CLEARANCE } from '../components/AnimatedTabBar';
import UpgradeModal from '../components/UpgradeModal';
import { useSubscriptionContext } from '../context/SubscriptionContext';
import { useStore } from '../store/useStore';
import { useFeedStore } from '../store/useFeedStore';
import { useDemoAction } from '../dev/demo';
import { FeedCard } from '../feed/cards';
import { FeedGenerator, FeedItem, FeedLink } from '../feed/generator';
import { ROLES, Role, RoleId, roleById } from '../feed/roles';

const BATCH = 12;
/** Free accounts can open the first problems of each practice category (matches PracticeScreen). */
const FREE_PROBLEMS = 2;

export default function FeedScreen() {
  const { height } = useWindowDimensions();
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

  const [picking, setPicking] = useState(false);
  const [upgrade, setUpgrade] = useState(false);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [active, setActive] = useState(0);
  const generator = useRef<FeedGenerator | null>(null);
  const list = useRef<FlatList<FeedItem>>(null);
  const furthest = useRef(-1);

  // A new role (or a new subscription state) starts a new feed from the top.
  useEffect(() => {
    if (!role) return;
    generator.current = new FeedGenerator(role, isSubscribed, useFeedStore.getState().seen);
    furthest.current = -1;
    setActive(0);
    setItems(generator.current.next(BATCH));
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [role, isSubscribed]);

  const more = useCallback(() => {
    if (generator.current) setItems((prev) => [...prev, ...generator.current!.next(BATCH)]);
  }, []);

  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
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
    if (!isSubscribed && link.number > FREE_PROBLEMS) { setUpgrade(true); return; }
    navigation.navigate('PracticeTab', { screen: link.route, params: { problemId: link.id }, initial: false });
  }, [navigation, isSubscribed]);
  const onUpgrade = useCallback(() => setUpgrade(true), []);

  useDemoAction('feed.role', useCallback((id: RoleId) => { setRole(id); setPicking(false); }, [setRole]));
  useDemoAction('feed.go', useCallback((n: number) => list.current?.scrollToOffset({ offset: Number(n) * height, animated: false }), [height]));
  useDemoAction('feed.kind', useCallback((kind: string) => {
    // Jump to the next card of a given kind, dealing more until one turns up.
    setItems((prev) => {
      let all = prev;
      for (let round = 0; round < 12; round++) {
        const at = all.findIndex((it, i) => i > active && (it.kind === kind || (it.kind === 'choice' && it.kicker === kind)));
        if (at >= 0) { setTimeout(() => list.current?.scrollToOffset({ offset: at * height, animated: false }), 60); return all; }
        if (!generator.current) break;
        all = [...all, ...generator.current.next(BATCH)];
      }
      return all;
    });
  }, [active, height]));

  const renderItem = useCallback(({ item, index }: { item: FeedItem; index: number }) => (
    <FeedCard
      item={item}
      height={height}
      active={index === active}
      onAnswer={onAnswer}
      onLink={onLink}
      onUpgrade={onUpgrade}
      linkLocked={item.link?.type === 'problem' && !isSubscribed && item.link.number > FREE_PROBLEMS}
    />
  ), [height, active, onAnswer, onLink, onUpgrade, isSubscribed]);

  if (!role || picking) {
    return (
      <>
        {focused && <StatusBar style="light" />}
        <RolePicker
          current={roleId}
          topInset={insets.top}
          onPick={(id) => { Haptics.selectionAsync().catch(() => {}); setRole(id); setPicking(false); }}
          onClose={role ? () => setPicking(false) : undefined}
        />
      </>
    );
  }

  const todayCount = day === new Date().toDateString() ? today : 0;

  return (
    <View style={styles.root}>
      {focused && <StatusBar style="light" />}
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
        getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 55 }}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={3}
        onEndReached={more}
        onEndReachedThreshold={3}
        keyboardShouldPersistTaps="handled"
      />

      <View style={[styles.header, { top: insets.top + 8 }]} pointerEvents="box-none">
        <Pressable style={styles.roleChip} onPress={() => setPicking(true)} accessibilityLabel="Change what you are studying">
          <Ionicons name={role.icon} size={16} color="#fff" />
          <Text style={styles.roleText} numberOfLines={1}>{role.label}</Text>
          <Ionicons name="chevron-down" size={14} color="#C7CEE4" />
        </Pressable>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Ionicons name="flame" size={15} color={streak > 0 ? '#FF9600' : '#7C86A8'} />
            <Text style={styles.statText}>{streak}</Text>
          </View>
          <View style={styles.stat}>
            <Ionicons name="albums-outline" size={15} color="#C7CEE4" />
            <Text style={styles.statText}>{todayCount}</Text>
          </View>
        </View>
      </View>

      {active === 0 && (
        <Animated.View entering={FadeIn.delay(900)} style={[styles.nudge, { bottom: TAB_BAR_CLEARANCE + 22 }]} pointerEvents="none">
          <Ionicons name="chevron-up" size={16} color="#C7CEE4" />
          <Text style={styles.nudgeText}>Swipe up</Text>
        </Animated.View>
      )}

      <UpgradeModal visible={upgrade} onClose={() => setUpgrade(false)} categoryName="the full feed" />
    </View>
  );
}

function RolePicker({
  current, topInset, onPick, onClose,
}: { current: RoleId | null; topInset: number; onPick: (id: RoleId) => void; onClose?: () => void }) {
  return (
    <LinearGradient colors={['#1B2036', '#0B0D18']} style={styles.root}>
      <ScrollView contentContainerStyle={[styles.picker, { paddingTop: topInset + 28, paddingBottom: TAB_BAR_CLEARANCE + 16 }]} showsVerticalScrollIndicator={false}>
        {onClose && (
          <Pressable onPress={onClose} hitSlop={12} style={styles.close} accessibilityLabel="Close">
            <Ionicons name="close" size={24} color="#C7CEE4" />
          </Pressable>
        )}
        <Text style={styles.pickKicker}>YOUR FEED</Text>
        <Text style={styles.pickTitle}>What are you studying for?</Text>
        <Text style={styles.pickBody}>
          The feed deals quick questions, small games and problems for that role, one card at a time. It works offline and never runs out. You can change this whenever you like.
        </Text>
        {ROLES.map((r: Role, i) => (
          <Animated.View key={r.id} entering={FadeInDown.delay(60 + i * 40).duration(300)}>
            <Pressable style={[styles.role, current === r.id && { borderColor: r.color }]} onPress={() => onPick(r.id)}>
              <View style={[styles.roleIcon, { backgroundColor: `${r.color}30` }]}>
                <Ionicons name={r.icon} size={22} color={r.color} />
              </View>
              <View style={styles.roleBody}>
                <Text style={styles.roleLabel}>{r.label}</Text>
                <Text style={styles.roleBlurb}>{r.blurb}</Text>
              </View>
              <Ionicons name={current === r.id ? 'checkmark-circle' : 'chevron-forward'} size={20} color={current === r.id ? r.color : '#7C86A8'} />
            </Pressable>
          </Animated.View>
        ))}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B0D18' },
  header: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  roleChip: {
    flexDirection: 'row', alignItems: 'center', gap: 7, maxWidth: '62%', paddingVertical: 9, paddingHorizontal: 13,
    borderRadius: 999, backgroundColor: 'rgba(11,13,24,0.55)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.22)',
  },
  roleText: { flexShrink: 1, color: '#fff', fontSize: 14, fontWeight: '700' },
  stats: { flexDirection: 'row', gap: 8 },
  stat: {
    flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 9, paddingHorizontal: 11, borderRadius: 999,
    backgroundColor: 'rgba(11,13,24,0.55)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.22)',
  },
  statText: { color: '#fff', fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  nudge: { position: 'absolute', right: 22, alignItems: 'center' },
  nudgeText: { color: '#C7CEE4', fontSize: 12.5, fontWeight: '700' },
  picker: { paddingHorizontal: 22, maxWidth: 640, width: '100%', alignSelf: 'center' },
  close: { alignSelf: 'flex-end', marginBottom: 4 },
  pickKicker: { color: '#89E219', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  pickTitle: { color: '#fff', fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.8, marginTop: 6 },
  pickBody: { color: '#C7CEE4', fontSize: 16, lineHeight: 24, fontWeight: '500', marginTop: 10, marginBottom: 22 },
  role: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, marginBottom: 10, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)',
  },
  roleIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  roleBody: { flex: 1 },
  roleLabel: { color: '#fff', fontSize: 17, fontWeight: '800' },
  roleBlurb: { color: '#AEB6D4', fontSize: 13.5, fontWeight: '600', marginTop: 2 },
});
