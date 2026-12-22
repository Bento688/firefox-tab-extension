import { useEffect, useState } from 'react';
import type { WxtStorageItem } from 'wxt/utils/storage';

/** A saved setting. The value is null until it is loaded. */
export function useSetting<T>(item: WxtStorageItem<T, Record<string, unknown>>) {
  const [value, setValue] = useState<T | null>(null);

  useEffect(() => {
    item.getValue().then((saved) => setValue(() => saved));
    return item.watch((next) => {
      // The page in use makes the changes itself. Its own older changes arrive
      // here late, and would make a drag jump back.
      if (!document.hasFocus()) setValue(() => next);
    });
  }, [item]);

  function save(next: T) {
    setValue(() => next);
    item.setValue(next);
  }

  return [value, save] as const;
}
