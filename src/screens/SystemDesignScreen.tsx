import React, { useMemo, useRef, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  runOnJS,
} from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { colors, spacing, borderRadius, typography, shadows } from '../theme';
import BottomSheetModal from '../components/BottomSheetModal';
import { Confetti, SolvedBanner } from '../components/SolvedCelebration';
import { PracticeStackParamList } from '../navigation';
import { useStore } from '../store/useStore';
import { useDraftStore, getDraft, useDraftsHydrated, DesignDraft } from '../store/useDraftStore';
import { useDemoAction } from '../dev/demo';
import { problemKey } from '../data/practiceIndex';
import {
  getSystemDesignProblem,
  componentCatalog,
  ComponentType,
  SystemDesignProblem,
} from '../data/systemDesign';

type RouteP = RouteProp<PracticeStackParamList, 'SystemDesign'>;

const NODE_W = 88;
const NODE_H = 64;

/** Wait this long after the last canvas change before saving the draft. */
const SAVE_DEBOUNCE_MS = 300;
/** The canvas size must hold still this long before a saved design is placed. */
const RESTORE_SETTLE_MS = 250;

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

interface NodeState {
  id: string;
  type: ComponentType;
  x: number;
  y: number;
}

interface EdgeState {
  from: string;
  to: string;
}

interface TestResult {
  pass: boolean;
  missingComponents: ComponentType[];
  missingConnections: [ComponentType, ComponentType][];
}

export default function SystemDesignScreen() {
  const navigation = useNavigation();
  const { params } = useRoute<RouteP>();
  const problem = getSystemDesignProblem(params.problemId);
  const markProblemComplete = useStore((st) => st.markProblemComplete);

  if (!problem) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.notFound}>Problem not found</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <SystemDesignProblemView
        // A new problem gets a fresh view (React Navigation reuses an open
        // screen of the same name), so nothing carries over between them.
        key={problem.id}
        problem={problem}
        onBack={() => navigation.goBack()}
        onResult={({ passed, total }) => {
          if (total > 0 && passed === total) markProblemComplete(problemKey('SystemDesign', problem.id));
        }}
      />
    </SafeAreaView>
  );
}

interface SystemDesignProblemViewProps {
  problem: SystemDesignProblem;
  /** When true, hides hints + the worked solution (used inside a test). */
  embedded?: boolean;
  /** Fired on "Test diagram" with matched / required requirement counts. */
  onResult?: (r: { passed: number; total: number }) => void;
  onBack?: () => void;
}

export function SystemDesignProblemView({
  problem,
  embedded,
  onResult,
  onBack,
}: SystemDesignProblemViewProps) {
  const [nodes, setNodes] = useState<NodeState[]>([]);
  const [edges, setEdges] = useState<EdgeState[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [solutionOpen, setSolutionOpen] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ w: 0, h: 0 });
  // Canvas size that saved positions are measured against. While a node is
  // selected the help banner wraps to two lines and the canvas is briefly a
  // line shorter; measuring against the size without that means a design
  // saved mid-selection comes back exactly where it was.
  const canvasSizeRef = useRef(canvasSize);
  if (selectedId === null) canvasSizeRef.current = canvasSize;
  const nextIdRef = useRef(0);
  // Set when a check passes outside a test: drives the confetti and the
  // solved banner. runId gives the confetti a fresh key so a re-run fires it again.
  const [celebration, setCelebration] = useState<{ runId: number; firstSolve: boolean } | null>(null);
  const runIdRef = useRef(0);

  const key = problemKey('SystemDesign', problem.id);
  const draftsHydrated = useDraftsHydrated();
  const saveDesign = useDraftStore((s) => s.saveDesign);
  const clearDraft = useDraftStore((s) => s.clearDraft);

  // Saved canvas, restored once per problem. Positions are stored as
  // fractions of the canvas, so it waits for the canvas size to settle: the
  // first layout comes out ~60pt taller than the final one, and restoring
  // against it would push every node down (the lowest ones out of view).
  // Until it has run, nothing is saved, so the empty starting canvas can
  // never overwrite a saved design.
  const restoredKeyRef = useRef<string | null>(null);
  // False while a saved design may still be on its way in, so the empty
  // canvas hint does not flash first.
  const [restoreSettled, setRestoreSettled] = useState(!!embedded);
  useEffect(() => {
    if (embedded || !draftsHydrated || canvasSize.w <= 0 || canvasSize.h <= 0) return;
    if (restoredKeyRef.current === key) return;
    // Every new layout restarts the wait.
    const t = setTimeout(() => restore(), RESTORE_SETTLE_MS);
    return () => clearTimeout(t);
  }, [embedded, draftsHydrated, key, canvasSize.w, canvasSize.h]);

  const restore = () => {
    if (restoredKeyRef.current === key) return;
    restoredKeyRef.current = key;
    setRestoreSettled(true);
    const design = getDraft(key)?.design;
    if (!design || design.nodes.length === 0) return;
    const spanX = Math.max(0, canvasSizeRef.current.w - NODE_W);
    const spanY = Math.max(0, canvasSizeRef.current.h - NODE_H);
    // Index in the saved list -> new node id. A type the app no longer has is
    // skipped (it has no palette entry to draw), along with its connections.
    const ids: (string | undefined)[] = [];
    const restoredNodes: NodeState[] = [];
    for (const n of design.nodes) {
      if (!(n.type in componentCatalog)) {
        ids.push(undefined);
        continue;
      }
      const id = `n${nextIdRef.current++}`;
      ids.push(id);
      restoredNodes.push({
        id,
        type: n.type as ComponentType,
        x: Math.round(clamp01(n.fx) * spanX),
        y: Math.round(clamp01(n.fy) * spanY),
      });
    }
    const restoredEdges: EdgeState[] = [];
    for (const [i, j] of design.edges) {
      const from = ids[i];
      const to = ids[j];
      if (from && to && from !== to) restoredEdges.push({ from, to });
    }
    // Prepend rather than replace, in case something was placed in the
    // moment before saved drafts finished loading.
    setNodes((prev) => [...restoredNodes, ...prev]);
    setEdges((prev) => [...restoredEdges, ...prev]);
  };

  // Save the canvas a moment after it stops changing (dragging a node changes
  // it on every frame). The pending save is kept so leaving the screen inside
  // the debounce window still writes the last change.
  const pendingSaveRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    // Saving before drafts have loaded would write this design over every
    // other saved draft on the device.
    if (embedded || restoredKeyRef.current !== key || !useDraftStore.persist.hasHydrated()) return;
    const save = () => {
      pendingSaveRef.current = null;
      if (nodes.length === 0) {
        clearDraft(key);
        return;
      }
      const spanX = canvasSizeRef.current.w - NODE_W;
      const spanY = canvasSizeRef.current.h - NODE_H;
      const index = new Map(nodes.map((n, i) => [n.id, i]));
      const round = (v: number) => Math.round(v * 10000) / 10000;
      const design: DesignDraft = {
        nodes: nodes.map((n) => ({
          type: n.type,
          fx: spanX > 0 ? round(clamp01(n.x / spanX)) : 0,
          fy: spanY > 0 ? round(clamp01(n.y / spanY)) : 0,
        })),
        edges: edges.flatMap((e): [number, number][] => {
          const i = index.get(e.from);
          const j = index.get(e.to);
          return i !== undefined && j !== undefined ? [[i, j]] : [];
        }),
      };
      saveDesign(key, design);
    };
    pendingSaveRef.current = save;
    const t = setTimeout(save, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(t);
    // Canvas size comes from canvasSizeRef when the save runs, so a resize
    // alone does not need to schedule one.
  }, [embedded, key, nodes, edges, saveDesign, clearDraft, restoreSettled]);
  useEffect(() => () => pendingSaveRef.current?.(), []);

  const addNode = useCallback(
    (type: ComponentType) => {
      const id = `n${nextIdRef.current++}`;
      // Drop near the center but staggered so they don't pile up.
      const offset = nodes.length * 22;
      const cx = Math.max(60, canvasSize.w / 2 - NODE_W / 2);
      const cy = Math.max(60, canvasSize.h / 2 - NODE_H / 2);
      setNodes((prev) => [
        ...prev,
        { id, type, x: cx + (offset % 80) - 40, y: cy + (offset % 60) - 30 },
      ]);
    },
    [nodes.length, canvasSize.w, canvasSize.h],
  );

  const moveNode = useCallback((id: string, dx: number, dy: number) => {
    setNodes((prev) =>
      prev.map((n) =>
        n.id === id
          ? {
              ...n,
              x: Math.max(0, Math.min(n.x + dx, canvasSize.w - NODE_W)),
              y: Math.max(0, Math.min(n.y + dy, canvasSize.h - NODE_H)),
            }
          : n,
      ),
    );
  }, [canvasSize.w, canvasSize.h]);

  const tapNode = useCallback(
    (id: string) => {
      setSelectedId((prev) => {
        if (prev === null) return id;
        if (prev === id) return null;
        // Create edge between prev and id if not present and not self.
        setEdges((existing) => {
          if (prev === id) return existing;
          const dup = existing.some(
            (e) => (e.from === prev && e.to === id) || (e.from === id && e.to === prev),
          );
          if (dup) return existing;
          return [...existing, { from: prev, to: id }];
        });
        return null;
      });
    },
    [],
  );

  const deleteNode = useCallback((id: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setEdges((prev) => prev.filter((e) => e.from !== id && e.to !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
  }, []);

  // Dev demo hooks (screen recordings): place nodes at fractional canvas
  // coords, connect by type, run the check.
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  useDemoAction('design.clear', useCallback(() => { setNodes([]); setEdges([]); setTestResult(null); }, []));
  useDemoAction('design.place', useCallback((p: { type: ComponentType; fx: number; fy: number }) => {
    const id = `n${nextIdRef.current++}`;
    const x = Math.round(p.fx * Math.max(0, canvasSize.w - NODE_W));
    const y = Math.round(p.fy * Math.max(0, canvasSize.h - NODE_H));
    setNodes((prev) => [...prev, { id, type: p.type, x, y }]);
  }, [canvasSize.w, canvasSize.h]));
  useDemoAction('design.connect', useCallback(([a, b]: [ComponentType, ComponentType]) => {
    const from = nodesRef.current.find((n) => n.type === a);
    const to = nodesRef.current.find((n) => n.type === b);
    if (!from || !to) return;
    setEdges((prev) => (prev.some((e) => e.from === from.id && e.to === to.id) ? prev : [...prev, { from: from.id, to: to.id }]));
  }, []));
  useDemoAction('design.test', () => runTest());
  useDemoAction('design.closeResult', useCallback(() => setTestResult(null), []));

  const runTest = () => {
    const presentTypes = new Set(nodes.map((n) => n.type));
    const missingComponents = problem.requiredComponents.filter(
      (c) => !presentTypes.has(c),
    );
    const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const neighbours = new Map<string, string[]>();
    for (const e of edges) {
      if (!nodeById[e.from] || !nodeById[e.to]) continue;
      neighbours.set(e.from, [...(neighbours.get(e.from) ?? []), e.to]);
      neighbours.set(e.to, [...(neighbours.get(e.to) ?? []), e.from]);
    }
    // A required link a-b also counts when only load balancers sit between
    // them (client → LB → API is the textbook shape), unless the problem
    // asks for the load balancer itself, in which case its own links are
    // required and checked directly.
    const passThrough = (t: ComponentType) =>
      t === 'load_balancer' && !problem.requiredComponents.includes('load_balancer');
    const linked = (a: ComponentType, b: ComponentType) =>
      nodes.some((start) => {
        if (start.type !== a) return false;
        const seen = new Set([start.id]);
        const queue = [start.id];
        while (queue.length) {
          for (const next of neighbours.get(queue.shift()!) ?? []) {
            if (seen.has(next)) continue;
            seen.add(next);
            const t = nodeById[next].type;
            if (t === b) return true;
            if (passThrough(t)) queue.push(next);
          }
        }
        return false;
      });
    const missingConnections = problem.requiredConnections.filter(([a, b]) => !linked(a, b));
    const pass = missingComponents.length === 0 && missingConnections.length === 0;
    const requiredTotal =
      problem.requiredComponents.length + problem.requiredConnections.length;
    const matched =
      requiredTotal - missingComponents.length - missingConnections.length;
    if (!embedded && pass && requiredTotal > 0) {
      // Read before onResult: the screen wrapper marks the problem complete there.
      const firstSolve = !useStore.getState().completedProblems[key];
      runIdRef.current += 1;
      setCelebration({ runId: runIdRef.current, firstSolve });
    } else {
      setCelebration(null);
    }
    setTestResult({ pass, missingComponents, missingConnections });
    onResult?.({ passed: matched, total: requiredTotal });
  };

  // Clears the whole canvas, after a confirm since it can't be undone. The
  // button is always in the header (even when there is nothing to clear) so
  // the header never shifts.
  const handleClear = () => {
    if (nodes.length === 0 && edges.length === 0) return;
    Alert.alert(
      'Clear the canvas?',
      'Every component and connection is removed. This can\'t be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            setNodes([]);
            setEdges([]);
            setSelectedId(null);
            setTestResult(null);
            setCelebration(null);
            if (!embedded) {
              // A saved design that has not been restored yet must not come
              // back over the cleared canvas.
              restoredKeyRef.current = key;
              setRestoreSettled(true);
              clearDraft(key);
            }
          },
        },
      ],
    );
  };

  const handleHint = () => {
    setHintLevel((l) => Math.min(3, l + 1));
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          {onBack && (
            <TouchableOpacity onPress={onBack} style={styles.headerBtn} hitSlop={8}>
              <Ionicons name="chevron-back" size={24} color={colors.ink} />
            </TouchableOpacity>
          )}
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {problem.title}
            </Text>
            <Text style={styles.headerTopic} numberOfLines={1}>
              {problem.topic}
            </Text>
          </View>
          {!embedded && (
            <>
              <TouchableOpacity
                onPress={handleHint}
                style={styles.headerBtn}
                hitSlop={8}
                accessibilityLabel="Hint"
              >
                <Ionicons name="bulb-outline" size={20} color={colors.inkLight} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setSolutionOpen(true)}
                style={styles.headerBtn}
                hitSlop={8}
                accessibilityLabel="Solution"
              >
                <Ionicons name="book-outline" size={20} color={colors.inkLight} />
              </TouchableOpacity>
            </>
          )}
          <TouchableOpacity
            onPress={handleClear}
            style={styles.headerBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear canvas"
          >
            <Ionicons name="refresh-outline" size={20} color={colors.inkLight} />
          </TouchableOpacity>
        </View>

        {/* Prompt strip */}
        <View style={styles.promptStrip}>
          <Text style={styles.promptText}>{problem.prompt}</Text>
        </View>

        {/* Contextual helper — switches copy based on whether a node is selected */}
        <View style={styles.helpBanner}>
          <Ionicons
            name={selectedId ? 'git-network-outline' : 'information-circle-outline'}
            size={14}
            color={colors.secondary}
          />
          <Text style={styles.helpBannerText}>
            {selectedId
              ? 'Tap another node to connect, or tap this one again to cancel.'
              : 'Long-press a node to delete it.'}
          </Text>
        </View>

        {/* Canvas */}
        <View
          style={styles.canvas}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setCanvasSize({ w: width, h: height });
          }}
        >
          {/* Edges */}
          {canvasSize.w > 0 && (
            <Svg
              style={StyleSheet.absoluteFill as any}
              width={canvasSize.w}
              height={canvasSize.h}
              pointerEvents="none"
            >
              {edges.map((e, i) => {
                const f = nodes.find((n) => n.id === e.from);
                const t = nodes.find((n) => n.id === e.to);
                if (!f || !t) return null;
                return (
                  <Line
                    key={i}
                    x1={f.x + NODE_W / 2}
                    y1={f.y + NODE_H / 2}
                    x2={t.x + NODE_W / 2}
                    y2={t.y + NODE_H / 2}
                    stroke={colors.inkLight}
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                );
              })}
            </Svg>
          )}

          {/* Nodes */}
          {nodes.map((n) => (
            <DraggableNode
              key={n.id}
              node={n}
              selected={selectedId === n.id}
              onTap={tapNode}
              onMove={moveNode}
              onLongPress={deleteNode}
            />
          ))}

          {/* Empty state */}
          {nodes.length === 0 && restoreSettled && (
            <View pointerEvents="none" style={styles.emptyCanvas}>
              <Ionicons name="git-network-outline" size={36} color={colors.inkLighter} />
              <Text style={styles.emptyCanvasText}>
                Tap a component below to drop it on the canvas.
              </Text>
            </View>
          )}
        </View>

        {/* Palette */}
        <View style={styles.paletteWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.palette}
          >
            {problem.palette.map((type) => {
              const spec = componentCatalog[type];
              return (
                <TouchableOpacity
                  key={type}
                  style={[styles.paletteBtn, { borderColor: spec.color }]}
                  activeOpacity={0.85}
                  onPress={() => addNode(type)}
                >
                  <Ionicons name={spec.icon as any} size={18} color={spec.color} />
                  <Text style={styles.paletteLabel}>{spec.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Test button */}
        <View style={styles.footer}>
          <TouchableOpacity
            onPress={runTest}
            disabled={nodes.length === 0}
            activeOpacity={0.85}
            style={[
              styles.testBtn,
              nodes.length === 0 && styles.testBtnDisabled,
              shadows.button(colors.primaryDark),
            ]}
          >
            <Ionicons name="checkmark-done-outline" size={18} color={colors.white} />
            <Text style={styles.testBtnText}>Test diagram</Text>
          </TouchableOpacity>
        </View>

        {/* Test result modal */}
        <ResultModal
          visible={testResult !== null}
          result={testResult}
          celebration={celebration}
          checkCount={problem.requiredComponents.length + problem.requiredConnections.length}
          onClose={() => setTestResult(null)}
        />

        {/* Hint chips (in-canvas overlay would be busy, render as a small stack above palette when active) */}
        <HintModal
          visible={hintLevel > 0}
          hints={problem.hints}
          shown={hintLevel}
          onMore={() => setHintLevel((l) => Math.min(3, l + 1))}
          onClose={() => setHintLevel(0)}
        />

        {/* Solution overlay */}
        <SolutionModal
          visible={solutionOpen}
          problem={problem}
          onClose={() => setSolutionOpen(false)}
        />
      </View>
    </GestureHandlerRootView>
  );
}

function DraggableNode({
  node,
  selected,
  onTap,
  onMove,
  onLongPress,
}: {
  node: NodeState;
  selected: boolean;
  onTap: (id: string) => void;
  onMove: (id: string, dx: number, dy: number) => void;
  onLongPress: (id: string) => void;
}) {
  const spec = componentCatalog[node.type];

  const pan = Gesture.Pan()
    .minDistance(6)
    .onChange((e) => {
      'worklet';
      runOnJS(onMove)(node.id, e.changeX, e.changeY);
    });
  const tap = Gesture.Tap()
    .maxDistance(5)
    .onEnd(() => {
      'worklet';
      runOnJS(onTap)(node.id);
    });
  const long = Gesture.LongPress()
    .minDuration(450)
    .onStart(() => {
      'worklet';
      runOnJS(onLongPress)(node.id);
    });
  const gesture = Gesture.Race(long, pan, tap);

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[
          styles.node,
          {
            left: node.x,
            top: node.y,
            borderColor: selected ? colors.secondary : spec.color,
          },
          selected && styles.nodeSelected,
        ]}
      >
        {/* The tint sits on an opaque base, so connection lines (drawn
            centre to centre underneath) don't show through the label. */}
        <View pointerEvents="none" style={[styles.nodeTint, { backgroundColor: `${spec.color}1A` }]} />
        <Ionicons name={spec.icon as any} size={18} color={spec.color} />
        <Text style={styles.nodeLabel} numberOfLines={1}>
          {spec.label}
        </Text>
      </Animated.View>
    </GestureDetector>
  );
}

function ResultModal({
  visible,
  result,
  celebration,
  checkCount,
  onClose,
}: {
  visible: boolean;
  result: TestResult | null;
  /** Set when this pass should celebrate (never inside a test). */
  celebration: { runId: number; firstSolve: boolean } | null;
  /** Required components plus required connections. */
  checkCount: number;
  onClose: () => void;
}) {
  if (!result) return null;
  const celebrate = result.pass && celebration !== null;
  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      overlay={celebrate ? <Confetti key={celebration.runId} /> : null}
    >
          {celebrate ? (
            <SolvedBanner
              key={celebration.runId}
              detail={`All ${checkCount} ${checkCount === 1 ? 'check' : 'checks'} passed`}
              firstSolve={celebration.firstSolve}
            />
          ) : (
            <View style={styles.modalHeaderRow}>
              <Ionicons
                name={result.pass ? 'checkmark-circle' : 'alert-circle'}
                size={28}
                color={result.pass ? colors.primary : colors.accent}
              />
              <Text style={styles.modalTitle}>
                {result.pass ? 'Looks good' : 'Almost there'}
              </Text>
            </View>
          )}
          <ScrollView style={{ maxHeight: 360 }}>
            {result.pass ? (
              <Text style={styles.modalBody}>
                All required components are placed and the key connections are in
                place. Tap the book icon for the worked solution and compare your
                reasoning.
              </Text>
            ) : (
              <>
                {result.missingComponents.length > 0 && (
                  <View style={styles.modalBlock}>
                    <Text style={styles.modalSubhead}>Missing components</Text>
                    {result.missingComponents.map((c) => (
                      <View key={c} style={styles.modalListRow}>
                        <Ionicons
                          name={componentCatalog[c].icon as any}
                          size={16}
                          color={componentCatalog[c].color}
                        />
                        <Text style={styles.modalListText}>
                          {componentCatalog[c].label}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
                {result.missingConnections.length > 0 && (
                  <View style={styles.modalBlock}>
                    <Text style={styles.modalSubhead}>Missing connections</Text>
                    {result.missingConnections.map(([a, b], i) => (
                      <View key={i} style={styles.modalListRow}>
                        <Text style={styles.modalListText}>
                          {componentCatalog[a].label}{' '}
                          <Text style={{ color: colors.inkLighter }}>↔</Text>{' '}
                          {componentCatalog[b].label}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}
          </ScrollView>
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.85}
            style={[
              styles.modalPrimary,
              shadows.button(result.pass ? colors.primary : colors.accent),
              { backgroundColor: result.pass ? colors.primary : colors.accent },
            ]}
          >
            <Text style={styles.modalPrimaryText}>
              {result.pass ? 'Nice' : 'Keep going'}
            </Text>
          </TouchableOpacity>
    </BottomSheetModal>
  );
}

function HintModal({
  visible,
  hints,
  shown,
  onMore,
  onClose,
}: {
  visible: boolean;
  hints: [string, string, string];
  shown: number;
  onMore: () => void;
  onClose: () => void;
}) {
  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
          <View style={styles.modalHeaderRow}>
            <Ionicons name="bulb" size={26} color="#F5B400" />
            <Text style={styles.modalTitle}>Hints</Text>
          </View>
          <ScrollView style={{ maxHeight: 340 }}>
            {hints.slice(0, shown).map((h, i) => (
              <View key={i} style={styles.hintCard}>
                <Text style={styles.hintIndex}>Hint {i + 1}</Text>
                <Text style={styles.hintText}>{h}</Text>
              </View>
            ))}
          </ScrollView>
          {shown < 3 ? (
            <TouchableOpacity
              onPress={onMore}
              activeOpacity={0.85}
              style={[
                styles.modalPrimary,
                shadows.button(colors.secondaryDark),
                { backgroundColor: colors.secondary },
              ]}
            >
              <Text style={styles.modalPrimaryText}>Reveal another hint</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.85}
              style={[
                styles.modalPrimary,
                shadows.button(colors.secondaryDark),
                { backgroundColor: colors.secondary },
              ]}
            >
              <Text style={styles.modalPrimaryText}>Got it</Text>
            </TouchableOpacity>
          )}
    </BottomSheetModal>
  );
}

function SolutionModal({
  visible,
  problem,
  onClose,
}: {
  visible: boolean;
  problem: SystemDesignProblem;
  onClose: () => void;
}) {
  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
          <View style={styles.modalHeaderRow}>
            <Ionicons name="book" size={26} color={colors.primary} />
            <Text style={styles.modalTitle}>Worked solution</Text>
          </View>
          <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ paddingBottom: spacing.md }}>
            <Text style={styles.modalBody}>{problem.solution}</Text>
            <View style={styles.solutionList}>
              <Text style={styles.modalSubhead}>Required components</Text>
              {problem.requiredComponents.map((c) => (
                <View key={c} style={styles.modalListRow}>
                  <Ionicons
                    name={componentCatalog[c].icon as any}
                    size={16}
                    color={componentCatalog[c].color}
                  />
                  <Text style={styles.modalListText}>
                    {componentCatalog[c].label}
                  </Text>
                </View>
              ))}
              <Text style={[styles.modalSubhead, { marginTop: spacing.md }]}>
                Required connections
              </Text>
              {problem.requiredConnections.map(([a, b], i) => (
                <View key={i} style={styles.modalListRow}>
                  <Text style={styles.modalListText}>
                    {componentCatalog[a].label}{' '}
                    <Text style={{ color: colors.inkLighter }}>↔</Text>{' '}
                    {componentCatalog[b].label}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.85}
            style={[
              styles.modalPrimary,
              shadows.button(colors.primary),
              { backgroundColor: colors.primary },
            ]}
          >
            <Text style={styles.modalPrimaryText}>Close</Text>
          </TouchableOpacity>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  notFound: {
    ...typography.bodyLarge,
    color: colors.inkLight,
    textAlign: 'center',
    marginTop: spacing['3xl'],
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  headerBtn: { padding: spacing.xs },
  headerCenter: { flex: 1 },
  headerTitle: { ...typography.headlineSmall, color: colors.ink },
  headerTopic: { ...typography.labelSmall, color: colors.inkLight, marginTop: 2 },

  promptStrip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  promptText: {
    ...typography.bodyMedium,
    color: colors.ink,
    lineHeight: 20,
  },

  helpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: `${colors.secondary}15`,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  helpBannerText: {
    ...typography.labelSmall,
    color: colors.ink,
    flex: 1,
  },

  canvas: {
    flex: 1,
    backgroundColor: colors.background,
    position: 'relative',
    overflow: 'hidden',
  },
  emptyCanvas: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  emptyCanvasText: {
    ...typography.bodyMedium,
    color: colors.inkLighter,
    textAlign: 'center',
  },

  node: {
    position: 'absolute',
    width: NODE_W,
    height: NODE_H,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    gap: 2,
    backgroundColor: colors.white,
  },
  nodeTint: {
    ...StyleSheet.absoluteFill,
    borderRadius: borderRadius.md - 2,
  },
  nodeSelected: {
    borderWidth: 3,
    ...shadows.sm,
  },
  nodeLabel: {
    ...typography.labelSmall,
    color: colors.ink,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },

  paletteWrap: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
  palette: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  paletteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 2,
    backgroundColor: colors.card,
  },
  paletteLabel: {
    ...typography.labelMedium,
    color: colors.ink,
    fontSize: 13,
  },

  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  testBtnDisabled: { opacity: 0.5 },
  testBtnText: {
    ...typography.labelLarge,
    color: colors.white,
    fontSize: 15,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 15, 25, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    ...shadows.lg,
  },
  modalGrabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  modalTitle: { ...typography.headlineSmall, color: colors.ink },
  modalBody: {
    ...typography.bodyMedium,
    color: colors.ink,
    lineHeight: 22,
  },
  modalBlock: { marginBottom: spacing.md },
  modalSubhead: {
    ...typography.labelSmall,
    color: colors.inkLight,
    letterSpacing: 1.2,
    marginBottom: spacing.xs,
  },
  modalListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 4,
  },
  modalListText: {
    ...typography.bodyMedium,
    color: colors.ink,
  },
  modalPrimary: {
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  modalPrimaryText: {
    ...typography.labelLarge,
    color: colors.white,
    fontSize: 15,
  },

  hintCard: {
    backgroundColor: '#FFF6D6',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
  },
  hintIndex: {
    ...typography.labelSmall,
    color: '#9A6F00',
    fontWeight: '700',
    marginBottom: 4,
  },
  hintText: {
    ...typography.bodyMedium,
    color: '#2D2400',
    lineHeight: 22,
  },

  solutionList: {
    marginTop: spacing.md,
  },
});
