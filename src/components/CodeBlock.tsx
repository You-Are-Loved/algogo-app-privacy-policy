import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Platform, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing, borderRadius, typography, wrapSafe } from '../theme';

// The study code block: dark body, a header in the topic's colour with the
// three window dots, comments tinted green, and an expand button that opens
// the snippet full screen. Same recipe as the Learn tab's "Example Code".

const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });

// Language-agnostic detection of comment lines (//, #, --, /* */, <!-- -->).
// Preprocessor directives (#include etc.) are code, not comments.
const FULL_LINE_COMMENT =
  /^\s*(\/\/|\/\*|\*|--\s|#(?!include|pragma|define|ifdef|ifndef|if\s|else|elif|endif|undef|!)|<!--)/;

// Split an inline trailing comment off a code line, or null if none.
const splitInlineComment = (line: string): [string, string] | null => {
  const slashes = line.indexOf('//');
  if (slashes > 0 && /\s/.test(line[slashes - 1])) {
    return [line.slice(0, slashes), line.slice(slashes)];
  }
  for (const marker of [' # ', ' -- ']) {
    const idx = line.indexOf(marker);
    if (idx > 0) return [line.slice(0, idx), line.slice(idx)];
  }
  return null;
};

/**
 * Python needs its own rule: `//` is floor division there, not a comment, and
 * a `#` only starts a comment when it sits outside a string.
 */
const splitPythonComment = (line: string): [string, string] | null => {
  let quote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '#') {
      return [line.slice(0, i), line.slice(i)];
    }
  }
  return null;
};

export type CodeLanguage = 'python' | 'auto';

/** Code text with comments tinted editor-green. */
export function CodeText({ code, style, language = 'auto' }: { code: string; style?: object; language?: CodeLanguage }) {
  const lines = code.split('\n');
  if (language === 'python') {
    return (
      <Text style={[styles.codeText, style]}>
        {lines.map((line, i) => {
          const tail = i < lines.length - 1 ? '\n' : '';
          const split = splitPythonComment(line);
          if (!split) return line + tail;
          return (
            <Text key={i}>
              {split[0]}
              <Text style={styles.codeComment}>{split[1]}</Text>
              {tail}
            </Text>
          );
        })}
      </Text>
    );
  }
  return (
    <Text style={[styles.codeText, style]}>
      {lines.map((line, i) => {
        const tail = i < lines.length - 1 ? '\n' : '';
        if (FULL_LINE_COMMENT.test(line)) {
          return (
            <Text key={i} style={styles.codeComment}>
              {line + tail}
            </Text>
          );
        }
        const split = splitInlineComment(line);
        if (split) {
          return (
            <Text key={i}>
              {split[0]}
              <Text style={styles.codeComment}>{split[1]}</Text>
              {tail}
            </Text>
          );
        }
        return line + tail;
      })}
    </Text>
  );
}

interface CodeBlockProps {
  code: string;
  /** Header colour: the topic's dark shade. */
  color: string;
  /** Small label in the header. */
  label?: string;
  /** Title shown in the full-screen viewer. */
  title?: string;
  /** How comments are recognised. Defaults to a language-agnostic guess. */
  language?: CodeLanguage;
  style?: StyleProp<ViewStyle>;
}

export default function CodeBlock({ code, color, label = 'Example Code', title, language = 'auto', style }: CodeBlockProps) {
  const insets = useSafeAreaInsets();
  const [fullscreen, setFullscreen] = useState(false);
  const text = code.replace(/\s+$/, '');

  // Long lines scroll sideways. iOS only shows the scroll bar while scrolling,
  // so when a line is wider than the block a soft fade on the right edge says
  // there is more, and it goes away once the reader scrolls to the end.
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [viewWidth, setViewWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  const overflows = viewWidth > 0 && contentWidth > viewWidth + 1;
  const flashed = useRef(false);
  useEffect(() => {
    if (overflows && !flashed.current) {
      flashed.current = true;
      scrollRef.current?.flashScrollIndicators();
    }
  }, [overflows]);

  return (
    <View style={[styles.block, style]}>
      <View style={[styles.header, { backgroundColor: color }]}>
        <View style={styles.dots}>
          <View style={[styles.dot, { backgroundColor: '#FF5F56' }]} />
          <View style={[styles.dot, { backgroundColor: '#FFBD2E' }]} />
          <View style={[styles.dot, { backgroundColor: '#27CA40' }]} />
        </View>
        <Text style={styles.headerText} numberOfLines={1}>{label}</Text>
        <TouchableOpacity
          style={styles.expandButton}
          onPress={() => setFullscreen(true)}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Show code full screen"
        >
          <Ionicons name="expand-outline" size={14} color="rgba(255,255,255,0.85)" />
        </TouchableOpacity>
      </View>
      <View>
        <ScrollView
          ref={scrollRef}
          horizontal
          contentContainerStyle={styles.scrollContent}
          onLayout={(e) => setViewWidth(e.nativeEvent.layout.width)}
          onContentSizeChange={(w) => setContentWidth(w)}
          onScroll={(e) => {
            const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
            setAtEnd(contentOffset.x + layoutMeasurement.width >= contentSize.width - 4);
          }}
          scrollEventThrottle={64}
        >
          <CodeText code={text} language={language} />
        </ScrollView>
        {overflows && !atEnd && (
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(30,30,30,0)', '#1E1E1E']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.fade}
          />
        )}
      </View>

      <Modal visible={fullscreen} animationType="slide" statusBarTranslucent onRequestClose={() => setFullscreen(false)}>
        <View style={[styles.fullscreenContainer, { paddingTop: insets.top }]}>
          <View style={[styles.fullscreenHeader, { backgroundColor: color }]}>
            <View style={styles.dots}>
              <View style={[styles.dot, { backgroundColor: '#FF5F56' }]} />
              <View style={[styles.dot, { backgroundColor: '#FFBD2E' }]} />
              <View style={[styles.dot, { backgroundColor: '#27CA40' }]} />
            </View>
            <Text style={styles.fullscreenTitle} numberOfLines={1}>{title ?? label}</Text>
            <TouchableOpacity
              style={styles.fullscreenClose}
              onPress={() => setFullscreen(false)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Close full screen code"
            >
              <Ionicons name="contract-outline" size={18} color={colors.white} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.fullscreenScroll} contentContainerStyle={{ paddingBottom: insets.bottom + spacing['2xl'] }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fullscreenCodeContainer}>
              <CodeText code={text} language={language} style={styles.fullscreenCodeText} />
            </ScrollView>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    backgroundColor: '#1E1E1E',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
    marginRight: spacing.md,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  headerText: {
    ...typography.labelSmall,
    color: 'rgba(255,255,255,0.6)',
    flexShrink: 1,
  },
  expandButton: {
    marginLeft: 'auto',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: spacing.md,
  },
  fade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 36,
  },
  codeText: {
    fontFamily: MONO,
    color: '#E0E0E0',
    fontSize: 13,
    lineHeight: wrapSafe(20),
  },
  codeComment: {
    color: '#7CB472',
    fontStyle: 'italic',
  },
  fullscreenContainer: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  fullscreenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  fullscreenTitle: {
    ...typography.labelMedium,
    color: colors.white,
    flex: 1,
  },
  fullscreenClose: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenScroll: {
    flex: 1,
  },
  fullscreenCodeContainer: {
    padding: spacing.lg,
  },
  fullscreenCodeText: {
    fontSize: 14,
    lineHeight: 22,
  },
});
