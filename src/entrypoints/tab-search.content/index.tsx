import type { BackgroundMessage, FrameMessage, OverlayMessage } from '#lib/messages';

const STYLES = `
  dialog {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    margin: 0;
    border: 0;
    padding: 0;
    overflow: hidden;
    background: transparent;
    outline: none;
  }
  dialog::backdrop {
    background: transparent;
  }
  iframe {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
    /* Must be the same as in the frame, or Firefox makes the frame opaque. */
    color-scheme: light;
  }
`;

export default defineContentScript({
  // Added by the background when the shortcut is pressed, so the extension
  // doesn't need access to every website.
  registration: 'runtime',

  async main(ctx) {
    // A modal <dialog> sits above everything on the page (even fullscreen video),
    // and gives the focus back to the page when it closes.
    const dialog = document.createElement('dialog');
    // The search is a page of the extension in a frame. Keys typed there don't
    // reach the webpage or other extensions, such as Vimium.
    const frame = document.createElement('iframe');
    const frameUrl = browser.runtime.getURL('/overlay.html');
    frame.src = frameUrl;
    frame.title = 'Tab Telescope';
    dialog.append(frame);

    // Firefox zooms the frame along with the page. This keeps the search the same size.
    function undoZoom(zoom: number) {
      frame.style.zoom = String(1 / zoom);
    }

    const getZoom: BackgroundMessage = { type: 'get-zoom' };
    undoZoom(await browser.runtime.sendMessage(getZoom));

    const ui = await createShadowRootUi(ctx, {
      name: 'tab-search',
      position: 'inline',
      anchor: 'html',
      // Keeps the frame out of reach of the page's own scripts.
      mode: 'closed',
      css: STYLES,
      onMount: (container) => container.append(dialog),
    });

    const tellFrame = (message: FrameMessage) => frame.contentWindow?.postMessage(message, frameUrl);

    function open() {
      dialog.showModal();
      frame.focus();
      // The frame stays loaded after the first time, so that it opens at once.
      tellFrame('open');
    }

    function close() {
      dialog.close();
      tellFrame('close');
    }

    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      close();
    });

    // Don't leave the overlay open in a tab the user has moved away from.
    ctx.addEventListener(document, 'visibilitychange', () => {
      if (document.hidden && dialog.open) close();
    });

    browser.runtime.onMessage.addListener((message: OverlayMessage) => {
      switch (message.type) {
        case 'toggle-overlay':
          return dialog.open ? close() : open();
        case 'close-overlay':
          return close();
        case 'set-zoom':
          return undoZoom(message.zoom);
        case 'is-overlay':
          return Promise.resolve(message.frameId === getFrameId(frame));
      }
    });

    ui.mount();
    open();
  },
});

function getFrameId(frame: HTMLIFrameElement) {
  // Only Firefox has this function, so the shared browser types leave it out.
  const runtime = browser.runtime as unknown as { getFrameId: (target: unknown) => number };
  return runtime.getFrameId(frame);
}
