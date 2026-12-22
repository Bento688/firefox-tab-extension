import ReactDOM from 'react-dom/client';

import KeyHints from '#components/KeyHints';
import TabSearch from '#components/TabSearch';

import '../../assets/tailwind.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <div className="w-[600px] bg-background">
    <TabSearch className="h-[420px]" onClose={() => window.close()} />
    <KeyHints className="border-t py-1.5" />
  </div>,
);
