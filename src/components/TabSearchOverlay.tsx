import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import ResizeHandles from '#components/ResizeHandles';
import StatusLine from '#components/StatusLine';
import TabSearch from '#components/TabSearch';
import { useKeyMode } from '#hooks/use-key-mode';
import { overlayStyle, useOverlaySize } from '#hooks/use-overlay-size';
import { useSetting } from '#hooks/use-setting';
import type { OverlayMessage } from '#lib/messages';
import { fontSizeSetting, type Size, type Theme, themeSetting } from '#lib/settings';
import type { ResizeCommand } from '#lib/vim';

// How much one key press changes the size, in pixels.
const RESIZE_STEP = { width: 60, height: 40 };

const TabSearchOverlay = () => {
  // The background adds this script when the shortcut is pressed, so it starts open.
  const [open, setOpen] = useState(true);
  const { size, resize, resetSize } = useOverlaySize();
  const [fontSize] = useSetting(fontSizeSetting);
  const [theme] = useSetting(themeSetting);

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

  if (!open || !size || !fontSize || !theme) return null;
  return (
    <OverlayDialog
      size={size}
      fontSize={fontSize}
      theme={theme}
      onResize={resize}
      onResetSize={resetSize}
      onClose={() => setOpen(false)}
    />
  );
};

type OverlayDialogProps = {
  size: Size;
  fontSize: number;
  theme: Theme;
  onResize: (size: Size) => void;
  onResetSize: () => void;
  onClose: () => void;
};

const OverlayDialog = ({
  size,
  fontSize,
  theme,
  onResize,
  onResetSize,
  onClose,
}: OverlayDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { mode, setMode, helpOpen, setHelpOpen, toggleKeybindings } = useKeyMode();

  // A modal <dialog> sits above everything on the page (even fullscreen video),
  // and gives the focus back to the page when it closes.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  /** The size on screen, which is smaller than the saved one in a small window. */
  function getSize(): Size {
    const { width, height } = dialogRef.current?.getBoundingClientRect() ?? size;
    return { width, height };
  }

  function handleResizeKey(change: ResizeCommand['type']) {
    if (change === 'reset-size') return onResetSize();
    const { width, height } = getSize();
    const direction = change === 'grow' ? 1 : -1;
    onResize({
      width: width + direction * RESIZE_STEP.width,
      height: height + direction * RESIZE_STEP.height,
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Tab Telescope"
      data-theme={theme}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // Only the backdrop reports the dialog itself as the target.
        if (event.target === event.currentTarget) onClose();
      }}
      style={{ ...overlayStyle(size), fontSize }}
      className="fixed inset-0 m-auto max-h-none max-w-none overflow-visible bg-transparent p-0 outline-none backdrop:bg-black/40"
    >
      <div
        // A click anywhere else must not stop the typing.
        onClick={(event) => event.currentTarget.querySelector('input')?.focus()}
        className="flex h-full flex-col overflow-hidden rounded-xl bg-background/98 shadow-2xl p-2 pt-1"
      >
        <fieldset className="flex min-h-0 min-w-0 flex-1 flex-col rounded-md border border-ring/60">
          <legend className="mx-auto px-2 font-mono text-primary">
            {helpOpen ? 'Keys' : 'Tabs'}
          </legend>
          <TabSearch
            className="min-h-0 flex-1 overflow-hidden rounded-b-md"
            mode={mode}
            onModeChange={setMode}
            helpOpen={helpOpen}
            onHelpChange={setHelpOpen}
            onResize={handleResizeKey}
            onClose={onClose}
          />
        </fieldset>
        <StatusLine
          className="shrink-0 pt-2"
          mode={mode}
          helpOpen={helpOpen}
          onHelpChange={setHelpOpen}
          onToggleKeybindings={toggleKeybindings}
        />
      </div>
      <ResizeHandles getSize={getSize} onResize={onResize} />
    </dialog>
  );
};

export default TabSearchOverlay;
