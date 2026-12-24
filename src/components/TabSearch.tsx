import { Command } from 'cmdk';
import { GlobeIcon, HistoryIcon, PinIcon } from 'lucide-react';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';

import Cheatsheet from '#components/Cheatsheet';
import { useVimLine } from '#hooks/use-vim-line';
import { getInsertAction, getStandardAction, isJk, type KeyMode } from '#lib/keymap';
import type { BackgroundMessage, ClosedTabInfo, TabInfo, TabList } from '#lib/messages';
import { displayUrl, type SearchResult, searchTabs } from '#lib/search-tabs';
import { cn } from '#lib/utils';
import { parseKeys, type ResizeCommand, type VimCommand } from '#lib/vim';

type TabSearchProps = {
  className?: string;
  isPopup?: boolean;
  mode: KeyMode;
  onModeChange: (mode: KeyMode) => void;
  helpOpen: boolean;
  onHelpChange: (open: boolean) => void;
  // Left out where the size is fixed.
  onResize?: (change: ResizeCommand['type']) => void;
  onClose: () => void;
};

// How many closed tabs show before the user types a search.
const RECENTLY_CLOSED = 5;

type AnyTab = TabInfo | ClosedTabInfo;

const isClosed = (tab: AnyTab): tab is ClosedTabInfo => 'sessionId' in tab;

/** Names a row of the list. A string, because cmdk works with strings. */
const rowId = (tab: AnyTab) => (isClosed(tab) ? `closed-${tab.sessionId}` : String(tab.id));

const send = (message: BackgroundMessage) => browser.runtime.sendMessage(message);

const TabSearch = ({
  className,
  isPopup = false,
  mode,
  onModeChange,
  helpOpen,
  onHelpChange,
  onResize,
  onClose,
}: TabSearchProps) => {
  const [tabs, setTabs] = useState<TabInfo[] | null>(null);
  const [closedTabs, setClosedTabs] = useState<ClosedTabInfo[]>([]);
  const vimLine = useVimLine(mode, onModeChange);
  const { inputRef, text: query } = vimLine;
  // The rowId of the highlighted tab.
  const [selected, setSelected] = useState('');
  const previousTabId = useRef<number>(undefined);
  const listRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDivElement>(null);
  // Normal mode keys that don't make a full command yet, such as "d" or "2".
  const pendingKeys = useRef('');
  // The last key in insert mode, and the highlighted tab before it.
  const previousInsertKey = useRef<{ press: globalThis.KeyboardEvent; selected: string } | null>(null);
  // Where the highlight goes back to when jk removes its j from the search.
  const selectedBeforeJk = useRef('');

  const openResults = useMemo(() => searchTabs(tabs ?? [], query), [tabs, query]);
  // Below the open tabs. A search looks through all of them.
  const closedResults = useMemo(
    () => searchTabs(query.trim() ? closedTabs : closedTabs.slice(0, RECENTLY_CLOSED), query),
    [closedTabs, query],
  );
  const results: SearchResult<AnyTab>[] = [...openResults, ...closedResults];

  const getTabs = (): Promise<TabList> => send({ type: 'get-tabs' });
  const reloadTabs = () => getTabs().then(showTabs);

  function showTabs(list: TabList) {
    setTabs(list.tabs);
    setClosedTabs(list.closedTabs);
    previousTabId.current = list.previousTabId;
  }

  useEffect(() => {
    reloadTabs();
  }, []);

  useEffect(() => {
    // Nothing is highlighted before the tabs are loaded, or when the highlighted
    // one is gone. It moves when it gets pinned, and hiding the list for the help
    // resets the scroll position.
    highlight(isListed(selected) ? selected : startRow());
  }, [tabs, closedTabs, helpOpen]);

  useEffect(() => {
    const focusInput = () => inputRef.current?.focus();
    focusInput();
    // Firefox renders the popup before showing it, and an invisible input can't
    // take the focus. The window gets it once the popup is visible.
    window.addEventListener('focus', focusInput);
    return () => window.removeEventListener('focus', focusInput);
    // Also when the mode or the help changes, because a click on them takes the focus.
  }, [mode, helpOpen]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
    highlight(isListed(selectedBeforeJk.current) ? selectedBeforeJk.current : startRow());
    selectedBeforeJk.current = '';
  }, [query]);

  function openTab(tab: AnyTab) {
    if (isClosed(tab)) send({ type: 'open-closed-tab', sessionId: tab.sessionId });
    else send({ type: 'activate-tab', tabId: tab.id });
    onClose();
  }

  function openSettings() {
    send({ type: 'open-settings' });
    onClose();
  }

  /** The best match, or without a search the previous tab, so that Enter goes back to it. */
  function startRow() {
    if (!query.trim()) return String(previousTabId.current ?? '');
    return results[0] ? rowId(results[0].tab) : '';
  }

  const isListed = (id: string) => results.some(({ tab }) => rowId(tab) === id);

  function select(result: SearchResult<AnyTab> | undefined) {
    highlight(result ? rowId(result.tab) : '');
  }

  function highlight(id: string) {
    setSelected(id);
    listRef.current?.querySelector(`[data-value="${id}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  const selectedIndex = () => results.findIndex(({ tab }) => rowId(tab) === selected);

  /** Moves the highlight. A single step wraps around, a longer one stops at the end. */
  function moveSelection(rows: number) {
    const last = results.length - 1;
    const target = selectedIndex() + rows;
    if (Math.abs(rows) === 1 && target < 0) select(results[last]);
    else if (Math.abs(rows) === 1 && target > last) select(results[0]);
    else select(results[Math.max(0, Math.min(target, last))]);
  }

  /** Half of the rows that fit in the list, for Ctrl+D and Ctrl+U. */
  function halfPage() {
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>('[data-value]');
    if (!list || !row) return 1;
    return Math.max(1, Math.round(list.clientHeight / row.offsetHeight / 2));
  }

  function openSelectedTab() {
    const tab = results[selectedIndex()]?.tab;
    if (tab) openTab(tab);
  }

  function closeSelectedTab() {
    const index = selectedIndex();
    // The closed tabs come after the open ones.
    const result = openResults[index];
    if (!result) return;
    // Move off the tab before it goes away, or the highlight goes back to the start.
    select(openResults[index + 1] ?? openResults[index - 1]);
    send({ type: 'close-tab', tabId: result.tab.id }).finally(reloadTabs);
  }

  async function reopenTab() {
    const tab = results[selectedIndex()]?.tab;
    const sessionId = tab && isClosed(tab) ? tab.sessionId : undefined;
    const tabId: number | undefined = await send({ type: 'reopen-tab', sessionId });
    const list = await getTabs();
    showTabs(list);
    // The search can hide the tab, and then the highlight must stay where it is.
    const [result] = searchTabs(list.tabs.filter((tab) => tab.id === tabId), query);
    if (result) setSelected(rowId(result.tab));
  }

  function togglePinSelectedTab() {
    const tab = openResults[selectedIndex()]?.tab;
    if (tab) send({ type: 'pin-tab', tabId: tab.id, pinned: !tab.pinned }).finally(reloadTabs);
  }

  function runCommand(command: VimCommand) {
    switch (command.type) {
      case 'down':
        return moveSelection(command.count);
      case 'up':
        return moveSelection(-command.count);
      case 'first':
        return select(results[Math.min(command.row ?? 1, results.length) - 1]);
      case 'last':
        return select(results[Math.min(command.row ?? results.length, results.length) - 1]);
      case 'open-tab':
        return openSelectedTab();
      case 'close-tab':
        return closeSelectedTab();
      case 'reopen-tab':
        return reopenTab();
      case 'toggle-pin':
        return togglePinSelectedTab();
      case 'help':
        return onHelpChange(true);
      case 'settings':
        return openSettings();
      case 'quit':
        return onClose();
      case 'grow':
      case 'shrink':
      case 'reset-size':
        return onResize?.(command.type);
      default:
        return vimLine.run(command);
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    // Escape and letters belong to the input method while it is composing.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;

    if (helpOpen) return handleHelpKey(event);

    switch (mode) {
      case 'normal':
        return handleNormalKey(event);
      case 'insert':
        return handleInsertKey(event);
      case 'standard':
        return handleStandardKey(event);
    }
  }

  /** While the keys are shown, the list behind them must not react. */
  function handleHelpKey(event: KeyboardEvent) {
    const { key, ctrlKey, altKey, metaKey } = event;
    const help = helpRef.current;
    if (!help || altKey || metaKey) return;

    const line = 40;
    const scroll = (top: number) => help.scrollBy({ top });

    if (ctrlKey) {
      // cmdk would move through the hidden list with the first four.
      if (!['j', 'k', 'n', 'p', 'd', 'u'].includes(key)) return;
      event.preventDefault();
      if (key === 'd') scroll(help.clientHeight / 2);
      if (key === 'u') scroll(-help.clientHeight / 2);
      return;
    }

    switch (key) {
      case 'j':
      case 'ArrowDown':
        scroll(line);
        break;
      case 'k':
      case 'ArrowUp':
        scroll(-line);
        break;
      case 'g':
      case 'Home':
        help.scrollTo({ top: 0 });
        break;
      case 'G':
      case 'End':
        help.scrollTo({ top: help.scrollHeight });
        break;
      case 'Escape':
      case 'q':
      case '?':
        onHelpChange(false);
        break;
      default:
        // Let keys such as Tab and F5 through.
        if (key.length > 1 && key !== 'Enter') return;
    }
    event.preventDefault();
  }

  function handleInsertKey(event: KeyboardEvent) {
    const previous = previousInsertKey.current;
    previousInsertKey.current = { press: event.nativeEvent, selected };

    if (previous && isJk(previous.press, event.nativeEvent)) {
      event.preventDefault();
      selectedBeforeJk.current = previous.selected;
      // The j is already in the search, so that typing it has no delay.
      vimLine.leaveInsert('j');
      return;
    }

    const action = getInsertAction(event.nativeEvent);
    if (!action) return;
    event.preventDefault();
    if (action === 'leave-insert') vimLine.leaveInsert();
    else vimLine.deleteBeforeCaret(action === 'delete-word' ? 'word' : 'all');
  }

  function handleStandardKey(event: KeyboardEvent) {
    const action = getStandardAction(event.nativeEvent);
    if (!action) return;
    event.preventDefault();
    if (!isRepeatedTabAction(event, action)) runCommand({ type: action });
  }

  function handleNormalKey(event: KeyboardEvent) {
    const { key, ctrlKey, altKey, metaKey } = event;
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(key)) return;

    const pending = pendingKeys.current;
    pendingKeys.current = '';

    if (ctrlKey && !altKey && !metaKey && ['d', 'u', 'r'].includes(key)) {
      event.preventDefault();
      if (key === 'r') vimLine.redo();
      else moveSelection(key === 'd' ? halfPage() : -halfPage());
      return;
    }
    if (ctrlKey || altKey || metaKey) return;

    // Escape first cancels an unfinished command, and only then closes the search.
    if (key === 'Escape' && pending) return event.preventDefault();

    const letter = { ArrowLeft: 'h', Backspace: 'h', ArrowRight: 'l' }[key] ?? key;
    if (letter.length > 1) return;

    // Keys without a meaning must not reach Firefox, which opens quick find on '.
    event.preventDefault();
    const command = parseKeys(pending + letter);
    if (command === 'incomplete') {
      pendingKeys.current = pending + letter;
    } else if (command) {
      if (!isRepeatedTabAction(event, command.type)) runCommand(command);
    }
  }

  return (
    // The list is filtered here instead of by cmdk, to rank by recent use and
    // to know which letters to highlight.
    <Command
      label="Search tabs"
      shouldFilter={false}
      loop
      vimBindings={mode !== 'standard'}
      value={selected}
      onValueChange={setSelected}
      onKeyDown={handleKeyDown}
      className={cn(
        'flex flex-col font-mono leading-[1.54] text-foreground',
        className,
      )}
    >
      <div className="flex shrink-0 items-center gap-2 border-b px-3 py-2.5">
        <span aria-hidden className="font-bold text-primary">&gt;</span>
        {/* cmdk jumps to the top of the list when its search changes, so it doesn't get ours. */}
        <Command.Input asChild value="">
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => vimLine.setText(event.target.value)}
            onClick={vimLine.moveToClick}
            readOnly={mode === 'normal' || helpOpen}
            placeholder="Search tabs"
            className="min-w-0 flex-1 bg-transparent caret-primary selection:bg-primary selection:text-background outline-none placeholder:text-muted-foreground"
          />
        </Command.Input>
        {tabs && (
          <span className="shrink-0 text-muted-foreground tabular-nums">
            {openResults.length}/{tabs.length}
          </span>
        )}
      </div>

      {helpOpen && (
        <Cheatsheet
          ref={helpRef}
          mode={mode}
          isPopup={isPopup}
          onOpenSettings={openSettings}
        />
      )}

      {/* Only hidden while the keys are shown, so that it keeps its selection. */}
      <Command.List
        ref={listRef}
        label="Tabs"
        hidden={helpOpen}
        className="min-h-0 flex-1 scroll-py-1 overflow-y-auto overscroll-contain py-1 outline-none [scrollbar-color:var(--ring)_transparent] [scrollbar-width:thin]"
      >
        {tabs && results.length === 0 && (
          <Command.Empty className="px-3 py-1 text-muted-foreground">No matching tabs</Command.Empty>
        )}
        {results.map(({ tab, titleIndices }) => (
          <Command.Item
            key={rowId(tab)}
            value={rowId(tab)}
            // Without this, cmdk jumps to the top of the list when the highlighted row goes away.
            forceMount
            onSelect={() => openTab(tab)}
            className={cn(
              'flex cursor-default items-center gap-2.5 border-l-2 border-transparent py-1 pr-3 pl-2.5 select-none data-[selected=true]:border-primary data-[selected=true]:bg-muted',
              isClosed(tab) && 'text-muted-foreground [&_img]:opacity-50',
            )}
          >
            <TabIcon url={tab.favIconUrl} />
            <span className="min-w-0 flex-1 truncate">
              <Highlighted text={tab.title} indices={titleIndices} />
            </span>
            {isClosed(tab) ? (
              <HistoryIcon aria-label="Closed" className="size-[0.92em] shrink-0" />
            ) : (
              tab.pinned && <PinIcon aria-label="Pinned" className="size-[0.92em] shrink-0 text-match" />
            )}
            <span className="max-w-[35%] shrink-0 truncate text-muted-foreground">
              {displayUrl(tab.url).split(/[/?#]/)[0]}
            </span>
          </Command.Item>
        ))}
      </Command.List>
    </Command>
  );
};

/** Holding a key down must not close a whole row of tabs. */
const isRepeatedTabAction = (event: KeyboardEvent, action: string) =>
  event.repeat && ['close-tab', 'reopen-tab', 'toggle-pin'].includes(action);

const TabIcon = ({ url }: { url?: string }) => {
  const [failed, setFailed] = useState(false);

  // Some pages have a security policy that blocks images from elsewhere.
  if (!url || failed) {
    return <GlobeIcon aria-hidden className="size-[1.23em] shrink-0 text-muted-foreground" />;
  }
  return <img src={url} alt="" className="size-[1.23em] shrink-0" onError={() => setFailed(true)} />;
};

const Highlighted = ({ text, indices }: { text: string; indices: Set<number> }) => {
  if (indices.size === 0) return text;

  // Split into runs, so that neighboring letters share one element.
  const runs: { text: string; matched: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const matched = indices.has(i);
    const last = runs.at(-1);
    if (last?.matched === matched) last.text += text.charAt(i);
    else runs.push({ text: text.charAt(i), matched });
  }

  return runs.map((run, i) =>
    run.matched ? (
      <mark key={i} className="bg-transparent font-bold text-match">{run.text}</mark>
    ) : (
      run.text
    ),
  );
};

export default TabSearch;
