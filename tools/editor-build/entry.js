// entry.js - lists what we take from CodeMirror. esbuild bundles it into js/editor/vendor/cm6.bundle.js.
export { EditorState, RangeSetBuilder, Compartment } from '@codemirror/state';
export { EditorView, Decoration, WidgetType, ViewPlugin, keymap, drawSelection, placeholder } from '@codemirror/view';
export { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
export { markdown, markdownLanguage, markdownKeymap } from '@codemirror/lang-markdown';
export { syntaxTree, HighlightStyle, syntaxHighlighting } from '@codemirror/language';
export { tags } from '@lezer/highlight';
