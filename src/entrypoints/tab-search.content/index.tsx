import ReactDOM from 'react-dom/client';

import TabSearchOverlay from '#components/TabSearchOverlay';

import '../../assets/tailwind.css';

export default defineContentScript({
  // Added by the background when the shortcut is pressed, so the extension
  // doesn't need access to every website.
  registration: 'runtime',
  cssInjectionMode: 'ui',

  async main(ctx) {
    const ui = await createShadowRootUi(ctx, {
      name: 'tab-search',
      position: 'inline',
      anchor: 'html',
      // Keeps tab titles and URLs hidden from the page's own scripts.
      mode: 'closed',
      // Keeps typing from triggering the page's keyboard shortcuts.
      isolateEvents: true,
      onMount: (container) => {
        const app = document.createElement('div');
        // Not on the shadow host: the page's own `.dark` styles would apply there.
        app.classList.add('dark');
        container.append(app);

        const root = ReactDOM.createRoot(app);
        root.render(<TabSearchOverlay />);
        return root;
      },
      onRemove: (root) => root?.unmount(),
    });

    ui.mount();
  },
});
