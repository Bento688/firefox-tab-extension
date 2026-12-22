import ReactDOM from 'react-dom/client';

import StatusLine from '#components/StatusLine';
import TabSearch from '#components/TabSearch';
import { useKeyMode } from '#hooks/use-key-mode';

import '../../assets/tailwind.css';

const Popup = () => {
  const { mode, setMode, toggleKeybindings } = useKeyMode();

  return (
    <div className="w-[600px] bg-background">
      <TabSearch
        className="h-[420px]"
        mode={mode}
        onModeChange={setMode}
        onClose={() => window.close()}
      />
      <StatusLine
        className="border-t px-3 py-1.5"
        mode={mode}
        isPopup
        onToggleKeybindings={toggleKeybindings}
      />
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(<Popup />);
