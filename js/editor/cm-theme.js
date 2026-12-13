// cm-theme.js - how the CodeMirror editor looks. Uses the shared colour names from css/tokens.css.
import { EditorView, HighlightStyle, syntaxHighlighting, tags as t } from './vendor/cm6.bundle.js';

export const theme = EditorView.theme({
  '&': { color: 'var(--text-body)', backgroundColor: 'transparent', fontFamily: 'var(--font-note)', fontSize: '17px', flex: '1', minHeight: '320px' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'inherit', lineHeight: '1.7', overflow: 'visible' },
  '.cm-content': { padding: '0', caretColor: 'var(--accent)' },
  '.cm-line': { padding: '0' },
  '.cm-cursor': { borderLeftColor: 'var(--accent)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { background: 'var(--select) !important' },
  '.cm-content ::selection, .cm-line::selection': { background: 'var(--select)' },
  '.cm-placeholder': { color: 'var(--text-faint)' },
  // headings (the # marks stay small and quiet)
  '.cm-h1': { fontFamily: 'var(--font-ui)', fontSize: '26px', fontWeight: '700', lineHeight: '1.4', color: 'var(--text-strong)' },
  '.cm-h2': { fontFamily: 'var(--font-ui)', fontSize: '19px', fontWeight: '700', lineHeight: '1.6', color: 'var(--text-strong)' },
  '.cm-h3, .cm-h4, .cm-h5, .cm-h6': { fontFamily: 'var(--font-ui)', fontSize: '16px', fontWeight: '700', color: 'var(--text-strong)' },
  '.cm-quote': { borderLeft: '2px solid var(--border-selected)', paddingLeft: '14px !important', color: 'var(--text-soft)' },
  '.cm-wikilink': { color: 'var(--link)', background: 'var(--link-bg)', borderRadius: '5px', padding: '1px 2px' },
  '.cm-tag': { color: 'var(--link)' },
  '.cm-taskdate': { fontFamily: 'var(--font-ui)', fontSize: '13px', background: 'var(--bg-raised)', border: '1px solid var(--border-strong)', borderRadius: '999px', padding: '0 8px', color: 'var(--text-soft)' },
  '.cm-adddate': { fontFamily: 'var(--font-ui)', fontSize: '12px', marginLeft: '8px', padding: '2px 9px', borderRadius: '999px', background: 'var(--bg-raised)', border: '1px dashed var(--border-strong)', color: 'var(--text-faint)', cursor: 'pointer' },
  '.cm-taskcal': { fontFamily: 'var(--font-ui)', fontSize: '13px', color: 'var(--ok)' },
  '.cm-task-done': { color: 'var(--text-muted)', textDecoration: 'line-through' },
  '.cm-checkbox': { width: '18px', height: '18px', accentColor: 'var(--accent)', margin: '0 8px 0 0', verticalAlign: 'middle', cursor: 'pointer' },
  '.cm-livelink': { color: 'var(--link)', textDecoration: 'underline' },
  '.cm-hr': { display: 'block', borderBottom: '1px solid var(--border-strong)', lineHeight: '1.2' },
});

// Colours for markdown parts (works the same with live view on or off).
export const highlight = syntaxHighlighting(HighlightStyle.define([
  { tag: t.heading, fontWeight: '700' },
  { tag: t.strong, fontWeight: '700', color: 'var(--text-strong)' },
  { tag: t.emphasis, fontStyle: 'italic' },
  { tag: t.strikethrough, textDecoration: 'line-through', color: 'var(--text-muted)' },
  { tag: t.monospace, fontFamily: 'var(--font-mono)', fontSize: '0.88em', color: 'var(--link)' },
  { tag: t.link, color: 'var(--link)' },
  { tag: t.url, color: 'var(--text-muted)' },
  { tag: [t.processingInstruction, t.meta, t.contentSeparator], color: 'var(--text-faint)' },
  { tag: t.quote, color: 'var(--text-soft)' },
]));
