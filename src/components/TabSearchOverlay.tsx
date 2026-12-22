import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import StatusLine from '#components/StatusLine';
import TabSearch from '#components/TabSearch';
import { useKeyMode } from '#hooks/use-key-mode';
import type { OverlayMessage } from '#lib/messages';

const TabSearchOverlay = () => {
  // The background adds this script when the shortcut is pressed, so it starts open.
  const [open, setOpen] = useState(true);

  useEffect(() => {
    function handleMessage(message: OverlayMessage) {
      if (message.type === 'toggle-overlay') setOpen((prev) => !prev);
    }

    // Don't leave the overlay open in a tab the user has moved away from.
    function handleVisibilityChange() {
      if (document.hidden) setOpen(false);
    }

    browser.runtime.onMessage.addListener(handleMessage);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      browser.runtime.onMessage.removeListener(handleMessage);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return open ? <OverlayDialog onClose={() => setOpen(false)} /> : null;
};

const OverlayDialog = ({ onClose }: { onClose: () => void }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { mode, setMode, toggleKeybindings } = useKeyMode();

  // A modal <dialog> sits above everything on the page (even fullscreen video),
  // and gives the focus back to the page when it closes.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Tab Search"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // Only the backdrop reports the dialog itself as the target.
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-x-0 top-[18vh] mx-auto w-[min(680px,calc(100vw-32px))] overflow-hidden rounded-xl bg-transparent p-0 shadow-2xl outline-none backdrop:bg-black/40"
    >
      <div className="bg-background/98 p-2 pt-1">
        <fieldset className="min-w-0 rounded-md border border-ring/60">
          <legend className="mx-auto px-2 font-mono text-[13px] text-primary">Tabs</legend>
          <TabSearch
            className="h-[min(420px,60vh)] overflow-hidden rounded-b-md"
            mode={mode}
            onModeChange={setMode}
            onClose={onClose}
          />
        </fieldset>
        <StatusLine className="pt-2" mode={mode} onToggleKeybindings={toggleKeybindings} />
      </div>
    </dialog>
  );
};

export default TabSearchOverlay;
