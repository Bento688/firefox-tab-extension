import { Command } from 'cmdk';
import { GlobeIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { BackgroundMessage, TabInfo } from '#lib/messages';
import { displayUrl, searchTabs } from '#lib/search-tabs';
import { cn } from '#lib/utils';

type TabSearchProps = {
  className?: string;
  onClose: () => void;
};

const send = (message: BackgroundMessage) => browser.runtime.sendMessage(message);

const TabSearch = ({ className, onClose }: TabSearchProps) => {
  const [tabs, setTabs] = useState<TabInfo[] | null>(null);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => searchTabs(tabs ?? [], query), [tabs, query]);

  useEffect(() => {
    send({ type: 'get-tabs' }).then(setTabs);
  }, []);

  useEffect(() => {
    const focusInput = () => inputRef.current?.focus();
    focusInput();
    // Firefox renders the popup before showing it, and an invisible input can't
    // take the focus. The window gets it once the popup is visible.
    window.addEventListener('focus', focusInput);
    return () => window.removeEventListener('focus', focusInput);
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [query]);

  function openTab(tabId: number) {
    send({ type: 'activate-tab', tabId });
    onClose();
  }

  return (
    // The list is filtered here instead of by cmdk, to rank by recent use and
    // to know which letters to highlight.
    <Command
      label="Search tabs"
      shouldFilter={false}
      loop
      className={cn(
        'flex flex-col bg-background font-mono text-[13px] leading-5 text-foreground',
        className,
      )}
    >
      <div className="flex shrink-0 items-center gap-2 border-b px-3 py-2.5">
        <span aria-hidden className="font-bold text-sky-400">&gt;</span>
        <Command.Input
          ref={inputRef}
          value={query}
          onValueChange={setQuery}
          placeholder="Search tabs"
          className="min-w-0 flex-1 bg-transparent caret-sky-400 outline-none placeholder:text-muted-foreground/60"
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
        className="min-h-0 flex-1 scroll-py-1 overflow-y-auto overscroll-contain py-1 outline-none [scrollbar-color:var(--color-zinc-600)_transparent] [scrollbar-width:thin]"
      >
        {tabs && (
          <Command.Empty className="px-3 py-1 text-muted-foreground">No matching tabs</Command.Empty>
        )}
        {results.map(({ tab, titleIndices }) => (
          <Command.Item
            key={tab.id}
            value={String(tab.id)}
            onSelect={() => openTab(tab.id)}
            className="flex cursor-default items-center gap-2.5 border-l-2 border-transparent py-1 pr-3 pl-2.5 select-none data-[selected=true]:border-sky-400 data-[selected=true]:bg-muted"
          >
            <TabIcon url={tab.favIconUrl} />
            <span className="min-w-0 flex-1 truncate">
              <Highlighted text={tab.title} indices={titleIndices} />
            </span>
            <span className="max-w-[35%] shrink-0 truncate text-muted-foreground/70">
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
    return <GlobeIcon aria-hidden className="size-4 shrink-0 text-muted-foreground/60" />;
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
      <mark key={i} className="bg-transparent font-bold text-amber-400">{run.text}</mark>
    ) : (
      run.text
    ),
  );
};

export default TabSearch;
