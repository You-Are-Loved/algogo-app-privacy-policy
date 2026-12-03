import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { EditorClipboardKeys, useEditorClipboard, DARK_EDITOR_KEYS } from '../components/EditorClipboardKeys';
import { RichText } from '../components/RichText';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { WebView, WebViewHandle, WebViewMessageEvent } from '../practice/webView';
import * as FileSystem from 'expo-file-system/legacy';

import { colors, spacing, borderRadius, typography, shadows } from '../theme';
import { PracticeStackParamList } from '../navigation';
import {
  getBugFixProblem,
  BugFixProblem,
  Difficulty,
  isRuleGraded,
  kindOf,
} from '../data/bugFixes';
import { buildPracticeHtml } from '../practice/practiceHtml';
import { buildBugFixHtml } from '../practice/bugFixHtml';
import { ensurePracticeRuntime } from '../practice/stageAssets';
import {
  ExecResult,
  ConsoleOutput,
  ResultBreakdown,
  RuleResultBreakdown,
} from '../practice/ResultViews';
import { gradeJava } from '../practice/gradeJava';
import BottomSheetModal from '../components/BottomSheetModal';
import { Confetti, SolvedBanner } from '../components/SolvedCelebration';
import { useDemoAction } from '../dev/demo';
import { useStore } from '../store/useStore';
import { useSavedCode, confirmStartOver } from '../practice/useSavedCode';
import { problemKey } from '../data/practiceIndex';

type RouteP = RouteProp<PracticeStackParamList, 'BugFix'>;

const DIFF_COLORS: Record<Difficulty, string> = {
  Easy: colors.primary,
  Medium: colors.accent,
  Hard: colors.error,
};

// Same shortcut bar as ProblemScreen — the symbols are useful across all three
// languages. Pythonic words like `def` are skipped here because the bug-fix
// editor handles JS and Java too.
const KEY_SHORTCUTS: { label: string; insert: string; cursorOffset?: number }[] = [
  { label: 'Tab', insert: '    ' },
  { label: ';', insert: ';' },
  { label: '( )', insert: '()', cursorOffset: 1 },
  { label: '[ ]', insert: '[]', cursorOffset: 1 },
  { label: '{ }', insert: '{}', cursorOffset: 1 },
  { label: '"', insert: '""', cursorOffset: 1 },
  { label: "'", insert: "''", cursorOffset: 1 },
  { label: '=', insert: '=' },
  { label: '==', insert: '==' },
  { label: '===', insert: '===' },
  { label: '!=', insert: '!=' },
  { label: '<', insert: '<' },
  { label: '>', insert: '>' },
  { label: '<=', insert: '<=' },
  { label: '>=', insert: '>=' },
  { label: '&&', insert: '&&' },
  { label: '||', insert: '||' },
  { label: '->', insert: '->' },
  { label: ',', insert: ', ' },
  { label: '.', insert: '.' },
  { label: 'return', insert: 'return ' },
  { label: 'if', insert: 'if ' },
  { label: 'else', insert: 'else ' },
  { label: 'for', insert: 'for ' },
  { label: 'while', insert: 'while ' },
  { label: 'break', insert: 'break;' },
];

interface BugFixProblemViewProps {
  problem: BugFixProblem;
  /** When true, hides the back button + bug explanation (used inside a test). */
  embedded?: boolean;
  /** Fired whenever a run/check completes, with the latest pass tally. */
  onResult?: (r: { passed: number; total: number }) => void;
  onBack?: () => void;
  /**
   * Distance from the top of the window to this view. Required when embedded
   * under other chrome (e.g. the test-session header) — KeyboardAvoidingView
   * measures relative to its parent, so without this the keyboard toolbar
   * hides behind the keyboard.
   */
  keyboardVerticalOffset?: number;
}

export function BugFixProblemView({
  problem,
  embedded,
  onResult,
  onBack,
  keyboardVerticalOffset = 0,
}: BugFixProblemViewProps) {
  const webRef = useRef<WebViewHandle>(null);
  const clipboard = useEditorClipboard(webRef);

  const [runtimeReady, setRuntimeReady] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExecResult | null>(null);
  const [resultsVisible, setResultsVisible] = useState(false);
  // Every test passed on the last run: confetti over the results sheet and
  // the solved banner in place of the summary row. runId re-keys the confetti
  // so each passing run gets its own burst.
  const [celebrate, setCelebrate] = useState(false);
  const [firstSolve, setFirstSolve] = useState(false);
  const [runId, setRunId] = useState(0);
  const [explanationVisible, setExplanationVisible] = useState(false);
  // Bug brief lives in a sheet that slides up just after the screen-entry
  // transition settles (mounting it already-open pops with no animation,
  // which feels jarring) and reopens from the header.
  const [problemVisible, setProblemVisible] = useState(false);
  useDemoAction('problem.openBrief', useCallback(() => setProblemVisible(true), []));
  useDemoAction('problem.closeBrief', useCallback(() => setProblemVisible(false), []));
  useDemoAction('problem.setCode', useCallback((code: string) => webRef.current?.postMessage(JSON.stringify({ type: 'reset', code })), []));
  useDemoAction('problem.run', () => handleRun());
  const [pageUri, setPageUri] = useState<string | null>(null);
  const [stagedDir, setStagedDir] = useState<string | null>(null);
  const [stageError, setStageError] = useState<string | null>(null);
  const [kbHeight, setKbHeight] = useState(0);

  const kind = kindOf(problem);
  const ruleGraded = isRuleGraded(problem.language);

  const key = problemKey('BugFix', problem.id);
  // The user's code is kept on the device outside test sessions; a test
  // always starts from the buggy code.
  const saved = useSavedCode({
    key,
    starter: problem.buggyCode,
    enabled: !embedded,
    applyCode: (code) => webRef.current?.postMessage(JSON.stringify({ type: 'reset', code })),
  });
  const initialCode = saved.initialCode;

  // Python uses the Pyodide page; everything else uses the lightweight host
  // (JS runs there; rule-graded languages just hand the code back).
  const html = useMemo(() => {
    if (initialCode == null) return null;
    if (problem.language === 'python') {
      return buildPracticeHtml({
        starter: initialCode,
        fnName: problem.functionName || '',
      });
    }
    return buildBugFixHtml({
      starter: initialCode,
      language: problem.language,
    });
  }, [problem.id, initialCode]);

  useEffect(() => {
    let cancelled = false;
    setPageUri(null);
    setStagedDir(null);
    setStageError(null);
    setRuntimeReady(false);
    if (html == null || initialCode == null) return;
    (async () => {
      try {
        const dir = await ensurePracticeRuntime();
        const file = dir + `bugfix-${problem.id}.html`;
        await FileSystem.writeAsStringAsync(file, html);
        if (!cancelled) {
          setStagedDir(dir);
          setPageUri(file);
        }
      } catch (e: any) {
        if (!cancelled) setStageError(e?.message || String(e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [problem.id, html, initialCode]);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = (e: any) => setKbHeight(e?.endCoordinates?.height || 0);
    const onHide = () => setKbHeight(0);
    const s = Keyboard.addListener(showEvt, onShow);
    const h = Keyboard.addListener(hideEvt, onHide);
    return () => {
      s.remove();
      h.remove();
    };
  }, []);

  const insertSnippet = (text: string, cursorOffset?: number) => {
    webRef.current?.postMessage(
      JSON.stringify({ type: 'insert', text, cursorOffset }),
    );
  };

  // The keyboard belongs to the WebView's editor, so Keyboard.dismiss() alone
  // won't hide it — blur the focused element inside the page.
  const blurEditor = () => {
    webRef.current?.injectJavaScript(
      'document.activeElement && document.activeElement.blur(); true;',
    );
    Keyboard.dismiss();
  };

  const handleRun = () => {
    if (!runtimeReady || running) return;
    setRunning(true);
    setResult(null);
    if (ruleGraded) {
      // Ask the WebView for the current code, then grade in TS.
      webRef.current?.postMessage(JSON.stringify({ type: 'run' }));
      return;
    }
    const examples = problem.examples || [];
    const hidden = problem.hiddenTests || [];
    const allTests = [
      ...examples.map((t) => ({ ...t, hidden: false })),
      ...hidden.map((t) => ({ ...t, hidden: true })),
    ];
    webRef.current?.postMessage(
      JSON.stringify({
        type: 'run',
        fnName: problem.functionName,
        tests: allTests,
      }),
    );
  };

  const doReset = () => {
    webRef.current?.postMessage(
      JSON.stringify({ type: 'reset', code: problem.buggyCode }),
    );
    setResult(null);
    saved.discard();
  };

  // Asks first when there is work to lose; an untouched editor resets at once.
  const handleReset = () => {
    // Nothing to reset until the editor page exists; clearing the saved code
    // first would leave the page to open on code the store no longer has.
    if (!webRef.current) return;
    confirmStartOver(saved.isUntouched(), doReset);
  };

  // Every finished run comes through here, whether the WebView graded it
  // (JS, Python) or it was graded on this side (rule-graded languages).
  const showResult = (r: ExecResult) => {
    const solved = !embedded && r.total > 0 && r.passed === r.total;
    if (solved) {
      // Read before onResult: the screen wrapper marks the problem complete
      // there, after which every solve would look like a repeat.
      setFirstSolve(!useStore.getState().completedProblems[key]);
      setRunId((n) => n + 1);
    }
    setCelebrate(solved);
    setResult(r);
    setRunning(false);
    setResultsVisible(true);
    onResult?.({ passed: r.passed, total: r.total });
  };

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if (clipboard.handleMessage(msg)) return;
      if (msg.type === 'log') {
        console.log('[wv]', msg.level, msg.message);
        return;
      }
      if (msg.type === 'ready') {
        setRuntimeReady(true);
      } else if (msg.type === 'change') {
        if (typeof msg.code === 'string') saved.onCodeChange(msg.code);
      } else if (msg.type === 'result') {
        showResult(msg.payload);
      } else if (msg.type === 'submit') {
        // Rule-graded path — grade in TS.
        if (ruleGraded && problem.rules) {
          showResult(gradeJava(msg.code || '', problem.rules));
        }
      } else if (msg.type === 'error') {
        showResult({
          passed: 0,
          total: 0,
          cases: [
            { hidden: false, pass: false, runtimeMs: 0, error: msg.error },
          ],
          totalRuntimeMs: 0,
        });
      }
    } catch {}
  };

  const diffColor = DIFF_COLORS[problem.difficulty];
  const isBuild = kind === 'build';

  // Slide the sheet up shortly after entry rather than popping it instantly.
  useEffect(() => {
    const t = setTimeout(() => setProblemVisible(true), 300);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={keyboardVerticalOffset}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <View style={styles.header}>
          {onBack && (
            <TouchableOpacity onPress={onBack} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={24} color={colors.ink} />
            </TouchableOpacity>
          )}
          <View style={styles.headerCenter}>
            <Text
              style={styles.headerTitle}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
            >
              {problem.title}
            </Text>
            <View style={styles.headerMetaRow}>
              <View
                style={[
                  styles.diffBadge,
                  { backgroundColor: `${diffColor}22` },
                ]}
              >
                <Text style={[styles.diffBadgeText, { color: diffColor }]}>
                  {problem.difficulty}
                </Text>
              </View>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => setProblemVisible(true)}
            style={styles.headerBtn}
            hitSlop={8}
            accessibilityLabel="Show problem"
          >
            <Ionicons name="document-text-outline" size={20} color={colors.inkLight} />
          </TouchableOpacity>
          {!embedded && (
            <TouchableOpacity
              onPress={() => setExplanationVisible(true)}
              style={styles.headerBtn}
              hitSlop={8}
            >
              <Ionicons name="bulb-outline" size={20} color={colors.inkLight} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={handleReset}
            style={styles.headerBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Reset code"
          >
            <Ionicons name="refresh-outline" size={20} color={colors.inkLight} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleRun}
            disabled={!runtimeReady || running}
            style={[
              styles.runIconBtn,
              (!runtimeReady || running) && styles.runIconBtnDisabled,
            ]}
            hitSlop={8}
            accessibilityLabel={runtimeReady ? 'Run' : 'Loading runtime'}
          >
            {running ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Ionicons name="play" size={18} color={colors.white} />
            )}
          </TouchableOpacity>
        </View>

        {/* Body: full-bleed editor. The bug brief, examples, checks and
            signature live in the reopenable problem sheet. */}
        <View style={styles.body}>
          <View style={styles.editorWrapFill}>
            {stageError ? (
              <View style={[styles.webviewFill, styles.editorErrorBox]}>
                <Text style={styles.editorErrorText}>
                  Couldn't prepare the editor: {stageError}
                </Text>
              </View>
            ) : pageUri && stagedDir ? (
              <WebView
                ref={webRef}
                originWhitelist={['file://*']}
                source={{ uri: pageUri }}
                allowingReadAccessToURL={stagedDir}
                allowFileAccess
                allowFileAccessFromFileURLs
                allowUniversalAccessFromFileURLs
                onMessage={onMessage}
                javaScriptEnabled
                domStorageEnabled
                allowsBackForwardNavigationGestures={false}
                scrollEnabled={false}
                hideKeyboardAccessoryView
                automaticallyAdjustContentInsets={false}
                contentInsetAdjustmentBehavior="never"
                injectedJavaScriptBeforeContentLoaded="window.isReactNativeWebView = true; true;"
                style={styles.webviewFill}
              />
            ) : (
              <View style={[styles.webviewFill, styles.editorLoadingBox]}>
                <ActivityIndicator color={colors.secondary} />
                <Text style={styles.editorLoadingText}>Preparing editor…</Text>
              </View>
            )}
          </View>
        </View>

        {/* Code-symbol toolbar */}
        {kbHeight > 0 && (
          <View style={styles.kbBar}>
            <ScrollView
              horizontal
              keyboardShouldPersistTaps="always"
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.kbBarInner}
            >
              <TouchableOpacity
                style={styles.kbKey}
                activeOpacity={0.7}
                onPress={blurEditor}
                accessibilityLabel="Hide keyboard"
              >
                <Ionicons name="chevron-down" size={16} color="#d4d4f0" />
              </TouchableOpacity>
              <EditorClipboardKeys clipboard={clipboard} keyStyle={styles.kbKey} look={DARK_EDITOR_KEYS} />
              {KEY_SHORTCUTS.map((s) => (
                <TouchableOpacity
                  key={s.label}
                  style={styles.kbKey}
                  activeOpacity={0.7}
                  onPress={() => insertSnippet(s.insert, s.cursorOffset)}
                >
                  <Text style={styles.kbKeyText}>{s.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

      </KeyboardAvoidingView>

      {/* Results modal */}
      <BottomSheetModal
        visible={resultsVisible && result !== null}
        onClose={() => setResultsVisible(false)}
        overlay={celebrate ? <Confetti key={runId} /> : null}
      >
            <View style={styles.modalHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Results</Text>
                {result && (
                  <Text style={styles.modalSubtitle}>
                    {result.passed} / {result.total}{' '}
                    {ruleGraded ? 'checks' : 'tests'} passed
                    {result.totalRuntimeMs > 0
                      ? ` · ${result.totalRuntimeMs} ms`
                      : ''}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                onPress={() => setResultsVisible(false)}
                hitSlop={8}
              >
                <Ionicons name="close" size={24} color={colors.inkLight} />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={{ maxHeight: 520 }}
              contentContainerStyle={{ paddingBottom: spacing.lg }}
              showsVerticalScrollIndicator={false}
            >
              {result &&
                (celebrate ? (
                  <SolvedBanner
                    key={runId}
                    title={isBuild ? undefined : 'Bug fixed!'}
                    detail={solvedDetail(result, ruleGraded ? 'check' : 'test')}
                    firstSolve={firstSolve}
                  />
                ) : (
                  <ResultSummary result={result} build={isBuild} />
                ))}
              {result && ruleGraded && (
                <RuleResultBreakdown result={result} />
              )}
              {result &&
                !ruleGraded &&
                problem.examples && (
                  <BugFixExecBreakdown
                    result={result}
                    examples={problem.examples}
                    functionName={problem.functionName || ''}
                  />
                )}
              {result && !ruleGraded && (
                <ConsoleOutput result={result} />
              )}
            </ScrollView>
      </BottomSheetModal>

      {/* Explanation modal */}
      <BottomSheetModal visible={explanationVisible} onClose={() => setExplanationVisible(false)}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{isBuild ? 'How to build it' : 'What was the bug'}</Text>
                <Text style={styles.modalSubtitle}>{problem.title}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setExplanationVisible(false)}
                hitSlop={8}
              >
                <Ionicons name="close" size={24} color={colors.inkLight} />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={{ maxHeight: 480 }}
              contentContainerStyle={{ paddingBottom: spacing.lg }}
            >
              {problem.hint && (
                <View style={styles.hintCard}>
                  <Text style={styles.hintLabel}>HINT</Text>
                  <Text style={styles.hintText}>{problem.hint}</Text>
                </View>
              )}
              <Text style={styles.modalBody}>{problem.explanation}</Text>
              {isBuild && problem.solution && (
                <>
                  <Text style={[styles.sectionLabel, { marginTop: spacing.lg }]}>
                    REFERENCE SOLUTION
                  </Text>
                  <View style={styles.signatureCard}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <Text style={styles.signatureText}>{problem.solution.trim()}</Text>
                    </ScrollView>
                  </View>
                </>
              )}
            </ScrollView>
      </BottomSheetModal>

      {/* Problem modal — drag down or tap outside to dismiss */}
      <BottomSheetModal
        visible={problemVisible}
        onClose={() => setProblemVisible(false)}
        header={
                <View style={styles.modalHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalTitle}>{problem.title}</Text>
                    <View style={styles.headerMetaRow}>
                      <View style={[styles.diffBadge, { backgroundColor: `${diffColor}22` }]}>
                        <Text style={[styles.diffBadgeText, { color: diffColor }]}>
                          {problem.difficulty}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => setProblemVisible(false)} hitSlop={8}>
                    <Ionicons name="close" size={24} color={colors.inkLight} />
                  </TouchableOpacity>
                </View>
        }
      >
            <ScrollView
              style={{ maxHeight: 460 }}
              contentContainerStyle={{ paddingBottom: spacing.md }}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.sectionLabel}>{isBuild ? 'BUILD IT' : 'FIX THE BUG'}</Text>
              <RichText text={problem.statement} style={styles.statement} codeSize={14} />

              {problem.examples && problem.examples.length > 0 && (
                <>
                  <Text style={[styles.sectionLabel, { marginTop: spacing.lg }]}>
                    EXAMPLES
                  </Text>
                  {problem.examples.map((ex, i) => (
                    <View key={i} style={styles.exampleCard}>
                      <Text style={styles.exampleHeader}>Example {i + 1}</Text>
                      <Text style={styles.exampleLine}>
                        <Text style={styles.exampleKey}>Input:  </Text>
                        <Text style={styles.exampleMono}>
                          {problem.functionName}(
                          {ex.input.map((a) => JSON.stringify(a)).join(', ')})
                        </Text>
                      </Text>
                      <Text style={styles.exampleLine}>
                        <Text style={styles.exampleKey}>Output: </Text>
                        <Text style={styles.exampleMono}>
                          {JSON.stringify(ex.expected)}
                        </Text>
                      </Text>
                    </View>
                  ))}
                </>
              )}

              {ruleGraded && problem.rules && (
                <>
                  <Text style={[styles.sectionLabel, { marginTop: spacing.lg }]}>
                    WHAT WE CHECK
                  </Text>
                  {problem.rules.map((rule, i) => (
                    <View key={i} style={styles.ruleRow}>
                      <Ionicons
                        name="ellipse"
                        size={6}
                        color={colors.inkLighter}
                        style={{ marginTop: 7 }}
                      />
                      <Text style={styles.ruleText}>{rule.label}</Text>
                    </View>
                  ))}
                </>
              )}

              {problem.functionSignature && (
                <>
                  <Text style={[styles.sectionLabel, { marginTop: spacing.lg }]}>
                    SIGNATURE
                  </Text>
                  <View style={styles.signatureCard}>
                    <Text style={styles.signatureText}>
                      {problem.functionSignature}
                    </Text>
                  </View>
                </>
              )}
            </ScrollView>
      </BottomSheetModal>
    </View>
  );
}

export default function BugFixScreen() {
  const navigation = useNavigation();
  const { params } = useRoute<RouteP>();
  const problem = getBugFixProblem(params.problemId);
  const markProblemComplete = useStore((st) => st.markProblemComplete);
  const insets = useSafeAreaInsets();

  if (!problem) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.notFoundText}>Problem not found</Text>
      </SafeAreaView>
    );
  }

  return (
    // White top inset so the status-bar area flows into the white header.
    <SafeAreaView style={styles.safeTop} edges={['top']}>
      <BugFixProblemView
        // A new problem gets a fresh view (React Navigation reuses an open
        // screen of the same name), so nothing carries over between them.
        key={problem.id}
        problem={problem}
        onBack={() => navigation.goBack()}
        onResult={({ passed, total }) => {
          if (total > 0 && passed === total) markProblemComplete(problemKey('BugFix', problem.id));
        }}
        // The top SafeAreaView inset pushes this view down from the window
        // top; without matching offset the keyboard toolbar hides behind
        // the keyboard (KeyboardAvoidingView measures relative to parent).
        keyboardVerticalOffset={insets.top}
      />
    </SafeAreaView>
  );
}

// Slimmer breakdown for bug-fix JS/Python — Blind75's ResultBreakdown expects
// a full Blind75Problem, but bug-fix problems only have examples + functionName.
function BugFixExecBreakdown({
  result,
  examples,
  functionName,
}: {
  result: ExecResult;
  examples: { input: any[]; expected: any }[];
  functionName: string;
}) {
  if (result.cases.length === 1 && result.cases[0].error && result.total === 0) {
    return (
      <View style={execStyles.errorBlock}>
        <Text style={execStyles.errorTitle}>Error</Text>
        <Text style={execStyles.errorMono}>{result.cases[0].error}</Text>
      </View>
    );
  }
  const visible = result.cases.filter((c) => !c.hidden);
  const hidden = result.cases.filter((c) => c.hidden);
  const hiddenPassed = hidden.filter((c) => c.pass).length;

  return (
    <View>
      {visible.map((c, i) => {
        const ex = examples[i];
        const inputStr = ex
          ? `${functionName}(${ex.input.map((a) => JSON.stringify(a)).join(', ')})`
          : null;
        return (
          <View key={i} style={execStyles.caseBlock}>
            <View style={execStyles.caseRow}>
              <Ionicons
                name={c.pass ? 'checkmark-circle' : 'close-circle'}
                size={18}
                color={c.pass ? colors.primary : colors.error}
              />
              <Text style={execStyles.caseLabel}>Example {i + 1}</Text>
              <Text style={execStyles.caseRuntime}>{c.runtimeMs} ms</Text>
            </View>
            {inputStr && (
              <View style={execStyles.caseDetail}>
                <Text style={execStyles.diffRow}>
                  <Text style={execStyles.diffLabel}>Input:    </Text>
                  <Text style={execStyles.diffMono}>{inputStr}</Text>
                </Text>
                <Text style={execStyles.diffRow}>
                  <Text style={execStyles.diffLabel}>Expected: </Text>
                  <Text style={execStyles.diffMono}>
                    {JSON.stringify(c.expected ?? ex.expected)}
                  </Text>
                </Text>
                {!c.pass &&
                  (c.error ? (
                    <Text style={execStyles.errorMono}>{c.error}</Text>
                  ) : (
                    <Text style={execStyles.diffRow}>
                      <Text style={execStyles.diffLabel}>Got:      </Text>
                      <Text style={execStyles.diffMono}>
                        {JSON.stringify(c.actual)}
                      </Text>
                    </Text>
                  ))}
              </View>
            )}
          </View>
        );
      })}
      {hidden.length > 0 && (
        <View style={execStyles.caseRow}>
          <Ionicons
            name={
              hiddenPassed === hidden.length
                ? 'checkmark-circle'
                : 'alert-circle'
            }
            size={18}
            color={
              hiddenPassed === hidden.length ? colors.primary : colors.accent
            }
          />
          <Text style={execStyles.caseLabel}>
            Hidden tests · {hiddenPassed} / {hidden.length} passed
          </Text>
        </View>
      )}
    </View>
  );
}

/** The line under the solved title, in the same words and numbers as the sheet subtitle. */
function solvedDetail(result: ExecResult, unit: 'test' | 'check'): string {
  const count = result.total === 1 ? `1 ${unit} passed` : `All ${result.total} ${unit}s passed`;
  return result.totalRuntimeMs > 0 ? `${count} · ${result.totalRuntimeMs} ms` : count;
}

function ResultSummary({ result, build }: { result: ExecResult; build?: boolean }) {
  const allPass = result.passed === result.total && result.total > 0;
  const someFail = result.passed < result.total;
  const fatal =
    result.cases.length === 1 && result.cases[0].error && result.total === 0;

  if (fatal) {
    return (
      <View style={[styles.summary, styles.summaryFail]}>
        <Ionicons name="close-circle" size={22} color={colors.error} />
        <Text style={styles.summaryText}>Your code didn't run</Text>
      </View>
    );
  }
  if (allPass) {
    return (
      <View style={[styles.summary, styles.summaryPass]}>
        <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
        <Text style={styles.summaryText}>{build ? 'All checks pass — ship it' : 'Bug fixed — nice catch'}</Text>
      </View>
    );
  }
  if (someFail) {
    return (
      <View style={[styles.summary, styles.summaryPartial]}>
        <Ionicons name="alert-circle" size={22} color={colors.accent} />
        <Text style={styles.summaryText}>
          {result.passed} / {result.total} passed
        </Text>
      </View>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  safeTop: { flex: 1, backgroundColor: colors.card },
  body: { flex: 1 },
  editorWrapFill: { flex: 1, backgroundColor: '#1e1e2e' },
  webviewFill: { flex: 1, backgroundColor: '#1e1e2e' },
  runIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.xs,
    ...shadows.button(colors.primaryDark),
  },
  runIconBtnDisabled: {
    backgroundColor: colors.borderDark,
  },
  notFoundText: {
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
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  backBtn: { padding: 4 },
  headerCenter: { flex: 1 },
  // lineHeight is cleared so adjustsFontSizeToFit can shrink long titles.
  headerTitle: { ...typography.headlineMedium, lineHeight: undefined, color: colors.ink },
  headerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  headerBtn: { padding: 6 },
  diffBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  diffBadgeText: { ...typography.labelSmall, fontWeight: '700' },
  langBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  langBadgeText: { ...typography.labelSmall, fontWeight: '700' },
  topicText: { ...typography.labelSmall, color: colors.inkLight },

  section: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  sectionLabel: {
    ...typography.labelSmall,
    color: colors.inkLighter,
    letterSpacing: 1.4,
    marginBottom: spacing.sm,
  },
  statement: { ...typography.bodyMedium, color: colors.ink, lineHeight: 22 },

  exampleCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderBottomWidth: 4,
    borderBottomColor: colors.borderDark,
    ...shadows.sm,
  },
  exampleHeader: {
    ...typography.labelLarge,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  exampleLine: { marginVertical: 2 },
  exampleKey: {
    fontFamily: 'System',
    fontSize: 13,
    fontWeight: '700',
    color: colors.inkLight,
  },
  exampleMono: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13,
    color: colors.ink,
  },

  ruleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: 4,
  },
  ruleText: { ...typography.bodyMedium, color: colors.ink, flex: 1 },

  signatureCard: {
    backgroundColor: '#1e1e2e',
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  signatureText: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13,
    color: '#d4d4f0',
  },

  editorSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  editorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  loadingTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    backgroundColor: `${colors.secondary}18`,
    borderRadius: borderRadius.full,
  },
  loadingTagText: { ...typography.labelSmall, color: colors.secondary },
  editorWrap: {
    height: 320,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: '#1e1e2e',
    ...shadows.sm,
  },
  webview: { backgroundColor: '#1e1e2e' },
  editorLoadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  editorLoadingText: {
    ...typography.labelMedium,
    color: colors.inkLighter,
  },
  editorErrorBox: {
    padding: spacing.md,
    justifyContent: 'center',
  },
  editorErrorText: {
    ...typography.labelMedium,
    color: colors.errorLight,
  },

  kbBar: {
    backgroundColor: '#1e1e2e',
    borderTopWidth: 1,
    borderTopColor: '#2a2a3e',
    paddingVertical: 6,
  },
  kbBarInner: {
    paddingHorizontal: spacing.sm,
    gap: spacing.xs,
  },
  kbKey: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    backgroundColor: '#2a2a3e',
    borderRadius: borderRadius.sm,
    marginRight: spacing.xs,
  },
  kbKeyText: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13,
    color: '#d4d4f0',
    fontWeight: '600',
  },

  runBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
  runBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    ...shadows.button(colors.primaryDark),
  },
  runBtnDisabled: {
    backgroundColor: colors.inkLighter,
  },
  runBtnText: {
    ...typography.labelLarge,
    color: colors.white,
    fontSize: 16,
  },

  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: { ...typography.headlineLarge, color: colors.ink },
  modalSubtitle: {
    ...typography.labelMedium,
    color: colors.inkLight,
    marginTop: 2,
  },
  modalBody: {
    ...typography.bodyMedium,
    color: colors.ink,
    lineHeight: 22,
  },
  hintCard: {
    backgroundColor: `${colors.accent}14`,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  hintLabel: {
    ...typography.labelSmall,
    color: colors.accent,
    letterSpacing: 1.4,
    marginBottom: 4,
  },
  hintText: { ...typography.bodyMedium, color: colors.ink, lineHeight: 22 },

  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  summaryPass: { backgroundColor: `${colors.primary}14` },
  summaryFail: { backgroundColor: `${colors.error}14` },
  summaryPartial: { backgroundColor: `${colors.accent}14` },
  summaryText: { ...typography.labelLarge, color: colors.ink },
});

const execStyles = StyleSheet.create({
  caseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 6,
  },
  caseLabel: { ...typography.bodyMedium, color: colors.ink, flex: 1 },
  caseRuntime: { ...typography.labelSmall, color: colors.inkLight },
  caseBlock: { marginBottom: spacing.xs },
  caseDetail: {
    marginLeft: 26,
    marginBottom: spacing.sm,
    paddingLeft: spacing.sm,
    borderLeftWidth: 2,
    borderLeftColor: colors.border,
  },
  errorBlock: {
    backgroundColor: '#1e1e2e',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginTop: spacing.xs,
  },
  errorTitle: {
    ...typography.labelMedium,
    color: colors.errorLight,
    marginBottom: 4,
  },
  errorMono: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 12,
    color: '#f7c9c9',
    lineHeight: 18,
  },
  diffRow: { marginVertical: 2 },
  diffLabel: {
    fontFamily: 'System',
    fontSize: 13,
    fontWeight: '700',
    color: colors.inkLight,
  },
  diffMono: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13,
    color: colors.ink,
  },
});

// Suppress unused import warning — ResultBreakdown is intentionally available
// for callers but BugFixScreen uses its own narrower variant.
void ResultBreakdown;
