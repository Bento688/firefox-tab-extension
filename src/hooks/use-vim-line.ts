import { useLayoutEffect, useRef, useState } from 'react';

import type { KeyMode } from '#lib/keymap';
import {
  clampCursor,
  deleteRange,
  deleteTarget,
  insertPosition,
  type Line,
  type LineCommand,
  moveCursor,
  replaceLetters,
  wordStartBefore,
} from '#lib/vim';

/** The search text, with Vim's cursor and editing for normal mode. */
export function useVimLine(mode: KeyMode, onModeChange: (mode: KeyMode) => void) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  // Only used in normal mode. The input has its own cursor while you type.
  const [cursor, setCursor] = useState(0);
  const undoStack = useRef<Line[]>([]);
  const redoStack = useRef<Line[]>([]);
  // The line before the current insert, because u undoes all of it at once.
  const beforeInsert = useRef<Line>({ text: '', cursor: 0 });
  const nextCaret = useRef<number | null>(null);

  const line = { text, cursor };

  useLayoutEffect(() => {
    // A read-only input has no visible cursor, so select one letter as the block cursor.
    if (mode === 'normal') inputRef.current?.setSelectionRange(cursor, cursor + 1);
  }, [mode, text, cursor]);

  useLayoutEffect(() => {
    if (nextCaret.current === null) return;
    inputRef.current?.setSelectionRange(nextCaret.current, nextCaret.current);
    nextCaret.current = null;
  });

  function setLine(next: Line) {
    setText(next.text);
    setCursor(next.cursor);
  }

  /** Saves the text for u, which puts the cursor where the change started, like Vim. */
  function remember(before: Line) {
    undoStack.current.push(before);
    redoStack.current = [];
  }

  function startInsert(next: Line) {
    beforeInsert.current = { text, cursor: next.cursor };
    nextCaret.current = next.cursor;
    setLine(next);
    onModeChange('insert');
  }

  /** `typed` is what the user typed to leave, which must not stay in the search. */
  function leaveInsert(typed = '') {
    const caret = inputRef.current?.selectionStart ?? text.length;
    const start = text.slice(0, caret).endsWith(typed) ? caret - typed.length : caret;
    const next = deleteRange(line, start, caret);
    if (next.text !== beforeInsert.current.text) remember(beforeInsert.current);
    setLine(clampCursor({ text: next.text, cursor: next.cursor - 1 }));
    onModeChange('normal');
  }

  /** Ctrl+W and Ctrl+U in insert mode. */
  function deleteBeforeCaret(amount: 'word' | 'all') {
    const caret = inputRef.current?.selectionStart ?? text.length;
    const start = amount === 'word' ? wordStartBefore(text, caret) : 0;
    // Without a change, nextCaret would stay set and move the cursor while typing.
    if (start === caret) return;
    const next = deleteRange(line, start, caret);
    nextCaret.current = next.cursor;
    setText(next.text);
  }

  function restore(from: Line[], to: Line[]) {
    const next = from.pop();
    if (!next) return;
    to.push(line);
    setLine(clampCursor(next));
  }

  const undo = () => restore(undoStack.current, redoStack.current);
  const redo = () => restore(redoStack.current, undoStack.current);

  function run(command: LineCommand) {
    switch (command.type) {
      case 'motion':
        setLine(moveCursor(line, command.motion, command.count));
        break;
      case 'insert':
        startInsert({ text, cursor: insertPosition(line, command.key) });
        break;
      case 'operator': {
        const next = deleteTarget(line, command.operator, command.target);
        if (command.operator === 'c') {
          startInsert(next ?? line);
        } else if (next && next.text !== text) {
          remember({ text, cursor: next.cursor });
          setLine(clampCursor(next));
        }
        break;
      }
      case 'replace': {
        const next = replaceLetters(line, command.letter, command.count);
        if (next) {
          remember(line);
          setLine(next);
        }
        break;
      }
      case 'undo':
        undo();
        break;
    }
  }

  /** A click moves the browser's own cursor, so bring the block cursor along. */
  function moveToClick() {
    if (mode !== 'normal' || !inputRef.current) return;
    const next = clampCursor({ text, cursor: inputRef.current.selectionStart ?? 0 });
    setCursor(next.cursor);
    inputRef.current.setSelectionRange(next.cursor, next.cursor + 1);
  }

  return { inputRef, text, setText, run, redo, leaveInsert, deleteBeforeCaret, moveToClick };
}
