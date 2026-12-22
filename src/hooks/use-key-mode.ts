import { useEffect, useState } from 'react';

import type { KeyMode } from '#lib/keymap';
import { keybindingsSetting } from '#lib/settings';

export function useKeyMode() {
  // Vim opens in insert mode, so that you can type right away.
  const [mode, setMode] = useState<KeyMode>('insert');
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    keybindingsSetting.getValue().then((value) => {
      if (value === 'standard') setMode('standard');
    });
  }, []);

  function toggleKeybindings() {
    const isStandard = mode === 'standard';
    setMode(isStandard ? 'insert' : 'standard');
    keybindingsSetting.setValue(isStandard ? 'vim' : 'standard');
  }

  return { mode, setMode, helpOpen, setHelpOpen, toggleKeybindings };
}
