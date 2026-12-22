import { useEffect, useState } from 'react';
import { storage } from 'wxt/utils/storage';

import type { KeyMode } from '#lib/keymap';

const keybindings = storage.defineItem<'vim' | 'standard'>('local:keybindings', {
  fallback: 'vim',
});

export function useKeyMode() {
  // Vim opens in insert mode, so that you can type right away.
  const [mode, setMode] = useState<KeyMode>('insert');
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    keybindings.getValue().then((value) => {
      if (value === 'standard') setMode('standard');
    });
  }, []);

  function toggleKeybindings() {
    const isStandard = mode === 'standard';
    setMode(isStandard ? 'insert' : 'standard');
    keybindings.setValue(isStandard ? 'vim' : 'standard');
  }

  return { mode, setMode, helpOpen, setHelpOpen, toggleKeybindings };
}
