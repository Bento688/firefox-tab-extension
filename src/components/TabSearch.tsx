import { Command } from 'cmdk';
import { GlobeIcon, PinIcon } from 'lucide-react';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';

import { getKeyAction, type KeyMode } from '#lib/keymap';
import type { BackgroundMessage, TabInfo } from '#lib/messages';
import { displayUrl, type SearchResult, searchTabs } from '#lib/search-tabs';
import { cn } from '#lib/utils';

type TabSearchProps = {
  className?: string;
  mode: KeyMode;
  onModeChange: (mode: KeyMode) => void;
  onClose: () => void;
};

const send = (message: BackgroundMessage) => browser.runtime.sendMessage(message);

const TabSearch = ({ className, mode, onModeChange, onClose }: TabSearchProps) => {
  const [tabs, setTabs] = useState<TabInfo[] | null>(null);
  const [query, setQuery] = useState('');
  // The id of the highlighted tab, as a string because cmdk works with strings.
  const [selected, setSelected] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pendingKey = useRef('');

  const results = useMemo(() => searchTabs(tabs ?? [], query), [tabs, query]);

  const loadTabs = () => send({ type: 'get-tabs' }).then(setTabs);

  useEffect(() => {
    loadTabs();
  }, []);

  useEffect(() => {
    const focusInput = () => inputRef.current?.focus();
    focusInput();
    // Firefox renders the popup before showing it, and an invisible input can't
    // take the focus. The window gets it once the popup is visible.
    window.addEventListener('focus', focusInput);
    return () => window.removeEventListener('focus', focusInput);
    // Also when the mode changes, because a click on it can take the focus.
  }, [mode]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [query]);

  function openTab(tabId: number) {
    send({ type: 'activate-tab', tabId });
    onClose();
  }

  function select(result: SearchResult | undefined) {
    const id = result ? String(result.tab.id) : '';
    setSelected(id);
    listRef.current?.querySelector(`[data-value="${id}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  function closeTab(index: number) {
    // Move off the tab before it goes away, or cmdk jumps to the top of the list.
    select(results[index + 1] ?? results[index - 1]);
    send({ type: 'close-tab', tabId: results[index]!.tab.id }).finally(loadTabs);
  }

  function togglePin({ id, pinned }: TabInfo) {
    send({ type: 'pin-tab', tabId: id, pinned: !pinned }).finally(loadTabs);
  }

  function handleKeyDown(event: KeyboardEvent) {
    // Escape and letters belong to the input method while it is composing.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;

    const action = getKeyAction(mode, event.nativeEvent, pendingKey.current);
    pendingKey.current = mode === 'normal' && !action && !event.repeat ? event.key : '';

    // Plain keys must do nothing else in normal mode, such as open Firefox's quick find.
    const isPlainKey = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (action || (mode === 'normal' && isPlainKey)) event.preventDefault();

    const index = results.findIndex(({ tab }) => String(tab.id) === selected);
    const current = results[index];

    switch (action) {
      case 'down':
        select(results[index + 1] ?? results[0]);
        break;
      case 'up':
        select(results[index - 1] ?? results.at(-1));
        break;
      case 'close-tab':
        if (current) closeTab(index);
        break;
      case 'toggle-pin':
        if (current) togglePin(current.tab);
        break;
      case 'insert':
      case 'normal':
        onModeChange(action);
        break;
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
        'flex flex-col font-mono text-[13px] leading-5 text-foreground',
        className,
      )}
    >
      <div className="flex shrink-0 items-center gap-2 border-b px-3 py-2.5">
        <span aria-hidden className="font-bold text-primary">&gt;</span>
        <Command.Input
          ref={inputRef}
          value={query}
          onValueChange={setQuery}
          readOnly={mode === 'normal'}
          placeholder="Search tabs"
          className="min-w-0 flex-1 bg-transparent caret-primary outline-none placeholder:text-muted-foreground"
        />
        {tabs && (
          <span className="shrink-0 text-muted-foreground tabular-nums">
            {results.length}/{tabs.length}
          </span>
        )}
      </div>

      <Command.List
        ref={listRef}
        label="Tabs"
        className="min-h-0 flex-1 scroll-py-1 overflow-y-auto overscroll-contain py-1 outline-none [scrollbar-color:var(--ring)_transparent] [scrollbar-width:thin]"
      >
        {tabs && (
          <Command.Empty className="px-3 py-1 text-muted-foreground">No matching tabs</Command.Empty>
        )}
        {results.map(({ tab, titleIndices }) => (
          <Command.Item
            key={tab.id}
            value={String(tab.id)}
            onSelect={() => openTab(tab.id)}
            className="flex cursor-default items-center gap-2.5 border-l-2 border-transparent py-1 pr-3 pl-2.5 select-none data-[selected=true]:border-primary data-[selected=true]:bg-muted"
          >
            <TabIcon url={tab.favIconUrl} />
            <span className="min-w-0 flex-1 truncate">
              <Highlighted text={tab.title} indices={titleIndices} />
            </span>
            {tab.pinned && <PinIcon aria-label="Pinned" className="size-3 shrink-0 text-match" />}
            <span className="max-w-[35%] shrink-0 truncate text-muted-foreground">
              {displayUrl(tab.url).split(/[/?#]/)[0]}
            </span>
          </Command.Item>
        ))}
      </Command.List>
    </Command>
  );
};

const TabIcon = ({ url }: { url?: string }) => {
  const [failed, setFailed] = useState(false);

  // Some pages have a security policy that blocks images from elsewhere.
  if (!url || failed) {
    return <GlobeIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />;
  }
  return <img src={url} alt="" className="size-4 shrink-0" onError={() => setFailed(true)} />;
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
