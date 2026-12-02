import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import type { WebViewHandle } from '../practice/webView';
import { colors, borderRadius } from '../theme';

type Copied = 'selection' | 'all' | null;

/**
 * Select all, Copy and Paste for the WebView code editors.
 *
 * Copy asks the page for the selected text (or all of it when nothing is
 * selected; see EDITOR_CLIPBOARD_JS) and writes it to the clipboard when the
 * page answers, so the screen's onMessage must pass messages to
 * `handleMessage`. Paste inserts at the cursor, replacing any selection.
 */
export function useEditorClipboard(webRef: React.RefObject<WebViewHandle | null>) {
  const [copied, setCopied] = useState<Copied>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const post = useCallback(
    (msg: object) => webRef.current?.postMessage(JSON.stringify(msg)),
    [webRef],
  );

  /** Returns true when the message was the page's answer to Copy. */
  const handleMessage = useCallback((msg: any): boolean => {
    if (msg?.type !== 'copyText') return false;
    const which: Copied = msg.all ? 'all' : 'selection';
    Clipboard.setStringAsync(String(msg.text ?? ''))
      .then(() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setCopied(which);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(null), 1600);
      })
      .catch(() => {});
    return true;
  }, []);

  const selectAll = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    post({ type: 'selectAll' });
  }, [post]);
  const copy = useCallback(() => post({ type: 'copy' }), [post]);
  const paste = useCallback(
    (text: string) => {
      if (text) post({ type: 'insert', text });
    },
    [post],
  );

  return { copied, handleMessage, selectAll, copy, paste };
}

export type EditorClipboard = ReturnType<typeof useEditorClipboard>;

/** Colours of the toolbar the keys sit in: the light paper bar or the dark editor bar. */
export interface EditorKeyLook {
  /** Key background, e.g. the screen's kbKey backgroundColor. */
  keyBackground: string;
  /** Icon and label colour. */
  ink: string;
  /** Colour of the "Copied" confirmation. */
  success: string;
  /** Thin line between these keys and the code shortcuts. */
  divider: string;
  /** Key border, when the screen's keys have one. */
  border?: string;
  radius: number;
}

/** The Python editor's light toolbar (paper keys with a hairline border). */
export const LIGHT_EDITOR_KEYS: EditorKeyLook = {
  keyBackground: colors.background,
  ink: colors.ink,
  success: colors.primaryDark,
  divider: colors.border,
  border: colors.border,
  radius: borderRadius.md,
};

/** The dark toolbar under the SQL, React and bug-fix editors. */
export const DARK_EDITOR_KEYS: EditorKeyLook = {
  keyBackground: '#2a2a3e',
  ink: '#d4d4f0',
  success: '#89e219',
  divider: '#3a3a52',
  radius: borderRadius.sm,
};

interface Props {
  clipboard: EditorClipboard;
  /** The screen's own key style, so these keys match the shortcut keys. */
  keyStyle: StyleProp<ViewStyle>;
  look: EditorKeyLook;
}

/**
 * The clipboard keys, rendered at the start of an editor's keyboard toolbar.
 * Paste uses the system paste control (UIPasteControl), which reads the
 * clipboard without iOS asking "Allow Paste?".
 */
export function EditorClipboardKeys({ clipboard, keyStyle, look }: Props) {
  const { copied } = clipboard;
  const copyColor = copied ? look.success : look.ink;
  const copyLabel = copied === 'all' ? 'Copied all' : copied ? 'Copied' : 'Copy';

  const pasteFromClipboard = async () => {
    try {
      clipboard.paste(await Clipboard.getStringAsync());
    } catch {
      // Nothing to paste, or the user declined.
    }
  };

  return (
    <>
      <TouchableOpacity
        style={keyStyle}
        activeOpacity={0.7}
        onPress={clipboard.selectAll}
        accessibilityRole="button"
        accessibilityLabel="Select all code"
      >
        <View style={styles.row}>
          <Ionicons name="scan-outline" size={14} color={look.ink} />
          <Text style={[styles.label, { color: look.ink }]}>Select all</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={keyStyle}
        activeOpacity={0.7}
        onPress={clipboard.copy}
        accessibilityRole="button"
        accessibilityLabel={copied ? copyLabel : 'Copy selection, or all code when nothing is selected'}
      >
        <View style={styles.row}>
          <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={14} color={copyColor} />
          <Text style={[styles.label, { color: copyColor }]}>{copyLabel}</Text>
        </View>
      </TouchableOpacity>

      {Clipboard.isPasteButtonAvailable ? (
        <View
          style={[
            styles.pasteWrap,
            {
              borderRadius: look.radius,
              borderWidth: look.border ? 1 : 0,
              borderColor: look.border,
              backgroundColor: look.keyBackground,
            },
          ]}
        >
          <Clipboard.ClipboardPasteButton
            onPress={(data) => {
              if (data.type === 'text') clipboard.paste(data.text);
            }}
            acceptedContentTypes={['plain-text']}
            displayMode="iconAndLabel"
            cornerStyle="fixed"
            backgroundColor={look.keyBackground}
            foregroundColor={look.ink}
            style={styles.pasteButton}
            accessibilityLabel="Paste"
          />
        </View>
      ) : (
        <TouchableOpacity
          style={keyStyle}
          activeOpacity={0.7}
          onPress={pasteFromClipboard}
          accessibilityRole="button"
          accessibilityLabel="Paste"
        >
          <View style={styles.row}>
            <Ionicons name="clipboard-outline" size={14} color={look.ink} />
            <Text style={[styles.label, { color: look.ink }]}>Paste</Text>
          </View>
        </TouchableOpacity>
      )}

      <View style={[styles.divider, { backgroundColor: look.divider }]} />
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  // The system paste control can't take a border or a radius of its own, so
  // a wrapper draws them and clips it. It stretches to the row's height.
  pasteWrap: {
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  pasteButton: {
    flex: 1,
    width: 86,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    marginVertical: 6,
    marginHorizontal: 2,
  },
});
