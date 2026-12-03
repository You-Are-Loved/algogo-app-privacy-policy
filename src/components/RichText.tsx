import React, { useMemo } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';

import { colors } from '../theme';

const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });

// `code`, **bold**, or *italic*. An italic span must open and close against
// a word (so `n * k`, `*args` and `a*b*c` stay plain) and holds no code.
const INLINE = /(`[^`]+`|\*\*[^*]+\*\*|(?<![\w*])\*(?=[^\s*])[^*\n`]*?[^\s*`]\*(?![\w*]))/g;

/**
 * Renders `code`, **bold** and *italic* inside a run of prose: pattern
 * articles, Feed cards and problem briefs. Code is set in Menlo at the size of
 * the sentence around it, and a code span never breaks across lines at its
 * own spaces.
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
              {part.slice(1, -1).replace(/ /g, ' ').replace(/-/g, '-⁠')}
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

const styles = StyleSheet.create({
  inlineCode: {
    fontFamily: MONO,
    fontWeight: 'normal',
  },
  bold: {
    fontWeight: '800',
    color: colors.ink,
  },
  italic: {
    fontStyle: 'italic',
  },
});
