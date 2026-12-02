import React from 'react';
import { NavigationContainer, useIsFocused } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import AnimatedTabBar from '../components/AnimatedTabBar';
import HomeScreen from '../screens/HomeScreen';
import CategoryScreen from '../screens/CategoryScreen';
import TermsScreen from '../screens/TermsScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import OnboardingCarouselScreen from '../screens/OnboardingCarouselScreen';
import { FLAGS } from '../config/flags';
import { navigationRef } from './ref';
import PracticeScreen from '../screens/PracticeScreen';
import ProblemScreen from '../screens/ProblemScreen';
import SystemDesignScreen from '../screens/SystemDesignScreen';
import BugFixScreen from '../screens/BugFixScreen';
import SqlProblemScreen from '../screens/SqlProblemScreen';
import ReactProblemScreen from '../screens/ReactProblemScreen';
import TestHomeScreen from '../screens/TestHomeScreen';
import TestBuilderScreen from '../screens/TestBuilderScreen';
import TestSessionScreen from '../screens/TestSessionScreen';
import TestResultsScreen from '../screens/TestResultsScreen';
import FeedScreen from '../screens/FeedScreen';

import { useStore, CURRENT_TERMS_VERSION } from '../store/useStore';
import { useSubscriptionContext } from '../context/SubscriptionContext';
import { ContentType } from '../data/allCategories';
import { ItemOutcome } from '../data/testMode';

// Stack param lists
export type TabStackParamList = {
  Home: { contentType?: ContentType };
  Category: { slug: string };
  /** A practice problem opened from a pattern article; back returns to the article. */
  Problem: { problemId: string };
};

export type PracticeStackParamList = {
  PracticeList: undefined;
  Problem: { problemId: string };
  SystemDesign: { problemId: string };
  BugFix: { problemId: string };
  SqlProblem: { problemId: string };
  ReactProblem: { problemId: string };
};

export type TestStackParamList = {
  TestHome: undefined;
  TestBuilder: { templateId?: string; duplicateFrom?: string } | undefined;
  TestSession: { templateId: string };
  TestResults: { outcomes: ItemOutcome[]; templateName: string };
};

export type RootStackParamList = {
  Terms: undefined;
  Onboarding: undefined;
  MainTabs: undefined;
};

export type TabParamList = {
  StudyTab: undefined;
  PracticeTab: undefined;
  TestTab: undefined;
  FeedTab: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();
const StudyStack = createNativeStackNavigator<TabStackParamList>();
const PracticeStackNav = createNativeStackNavigator<PracticeStackParamList>();
const TestStackNav = createNativeStackNavigator<TestStackParamList>();

// Swipe back from the left edge only. From iOS 26, react-native-screens
// defaults to a swipe anywhere on the screen, which fights the System
// Design canvas drags and text selection in the code editors. Limiting the
// swipe to the left 40 pt keeps edge swipe-back working; turning
// fullScreenGestureEnabled off instead stopped swipe-back altogether in the
// iOS 27 simulator.
const stackScreenOptions = { headerShown: false, gestureResponseDistance: { end: 40 } } as const;

// Eases each tab's content in when the tab gains focus. Done per-scene rather
// than with the navigator's `animation` option: that one animates a shared
// progress value and, when tabs are tapped mid-transition, can leave a scene
// stranded at opacity 0. Here the target is always 1, so fast tapping only
// ever restarts a fade toward fully visible.
const TAB_FADE_MS = 240;
function TabScene({ children }: { children: React.ReactNode }) {
  const focused = useIsFocused();
  const opacity = useSharedValue(1);
  const shift = useSharedValue(0);
  React.useEffect(() => {
    if (!focused) return;
    opacity.value = 0;
    shift.value = 14;
    opacity.value = withTiming(1, { duration: TAB_FADE_MS, easing: Easing.out(Easing.cubic) });
    shift.value = withTiming(0, { duration: TAB_FADE_MS, easing: Easing.out(Easing.cubic) });
  }, [focused, opacity, shift]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: shift.value }],
  }));
  return <Animated.View style={[{ flex: 1 }, style]}>{children}</Animated.View>;
}

function StudyStackNavigator() {
  return (
    <TabScene>
    <StudyStack.Navigator screenOptions={stackScreenOptions}>
      <StudyStack.Screen name="Home" component={HomeScreen} />
      <StudyStack.Screen
        name="Category"
        component={CategoryScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <StudyStack.Screen
        name="Problem"
        component={ProblemScreen}
        options={{ animation: 'slide_from_right' }}
      />
    </StudyStack.Navigator>
    </TabScene>
  );
}

function PracticeStackNavigator() {
  return (
    <TabScene>
    <PracticeStackNav.Navigator screenOptions={stackScreenOptions}>
      <PracticeStackNav.Screen name="PracticeList" component={PracticeScreen} />
      <PracticeStackNav.Screen
        name="Problem"
        component={ProblemScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <PracticeStackNav.Screen
        name="SystemDesign"
        component={SystemDesignScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <PracticeStackNav.Screen
        name="BugFix"
        component={BugFixScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <PracticeStackNav.Screen
        name="SqlProblem"
        component={SqlProblemScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <PracticeStackNav.Screen
        name="ReactProblem"
        component={ReactProblemScreen}
        options={{ animation: 'slide_from_right' }}
      />
    </PracticeStackNav.Navigator>
    </TabScene>
  );
}

function TestStackNavigator() {
  return (
    <TabScene>
    <TestStackNav.Navigator screenOptions={stackScreenOptions}>
      <TestStackNav.Screen name="TestHome" component={TestHomeScreen} />
      <TestStackNav.Screen
        name="TestBuilder"
        component={TestBuilderScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <TestStackNav.Screen
        name="TestSession"
        component={TestSessionScreen}
        options={{ animation: 'slide_from_bottom', gestureEnabled: false }}
      />
      <TestStackNav.Screen
        name="TestResults"
        component={TestResultsScreen}
        options={{ animation: 'slide_from_right', gestureEnabled: false }}
      />
    </TestStackNav.Navigator>
    </TabScene>
  );
}

// The feed is a single screen with no stack: it never pushes anything (a
// problem card hands off to the Practice tab), so the tab bar stays visible.
function FeedScene() {
  return (
    <TabScene>
      <FeedScreen />
    </TabScene>
  );
}

function MainTabs() {
  // Labels, icons, the sliding indicator, and hiding-on-content all live in
  // AnimatedTabBar; the navigator just supplies the routes.
  return (
    <Tab.Navigator
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="StudyTab" component={StudyStackNavigator} />
      <Tab.Screen name="PracticeTab" component={PracticeStackNavigator} />
      <Tab.Screen name="TestTab" component={TestStackNavigator} />
      <Tab.Screen name="FeedTab" component={FeedScene} />
    </Tab.Navigator>
  );
}

export default function Navigation() {
  const { acceptedTermsVersion, hasSeenOnboarding } = useStore();
  // Onboarding (which ends on the paywall) is skipped only for a real
  // purchase, so TestFlight and App Review installs still see it once.
  const { hasPurchase } = useSubscriptionContext();
  const needsTermsAcceptance = acceptedTermsVersion < CURRENT_TERMS_VERSION;
  const needsOnboarding = !hasSeenOnboarding && !hasPurchase;

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {needsTermsAcceptance ? (
          <Stack.Screen name="Terms" component={TermsScreen} options={{ animation: 'fade' }} />
        ) : needsOnboarding ? (
          <Stack.Screen
            name="Onboarding"
            component={FLAGS.newOnboarding ? OnboardingCarouselScreen : OnboardingScreen}
            options={{ animation: 'fade' }}
          />
        ) : (
          <Stack.Screen name="MainTabs" component={MainTabs} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
