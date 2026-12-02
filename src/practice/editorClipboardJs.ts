// Page-side half of the editor toolbar's Select all and Copy keys, shared by
// the four code editor pages (practiceHtml, sqlHtml, reactHtml, bugFixHtml).
// It is pasted into each page's module script, where `editorView` (the
// CodeMirror view) and `send` (post to the app) are already defined.
//
// Copy can't write the system clipboard from inside the page (WKWebView only
// allows that from a tap in the page itself), so the page sends the text and
// the app writes it (see EditorClipboardKeys).
//
// Keep this free of backticks and dollar-brace: it is interpolated into the
// pages' template strings.
export const EDITOR_CLIPBOARD_JS = `
function selectAllInEditor() {
  if (!editorView) return;
  editorView.dispatch({ selection: { anchor: 0, head: editorView.state.doc.length } });
  editorView.focus();
}

// Sends the selected text, or the whole document when nothing is selected.
function sendTextForCopy() {
  if (!editorView) return;
  const state = editorView.state;
  const ranges = state.selection.ranges.filter((r) => !r.empty);
  const all = ranges.length === 0;
  const text = all
    ? state.doc.toString()
    : ranges.map((r) => state.sliceDoc(r.from, r.to)).join('\\n');
  send({ type: 'copyText', text: text, all: all });
}
`;
