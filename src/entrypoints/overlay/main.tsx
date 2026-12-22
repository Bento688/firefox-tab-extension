import ReactDOM from 'react-dom/client';

import TabSearchOverlay from '#components/TabSearchOverlay';
import type { BackgroundMessage } from '#lib/messages';

import '../../assets/tailwind.css';

const message: BackgroundMessage = { type: 'is-overlay' };

// A website could put this page in a frame of its own, to trick the user into
// clicking on tabs. So only show them in the frame that our script added.
browser.runtime.sendMessage(message).then((isOverlay) => {
  if (isOverlay) ReactDOM.createRoot(document.getElementById('root')!).render(<TabSearchOverlay />);
});
