import ReactDOM from 'react-dom/client';

import StatusLine from '#components/StatusLine';
import TabSearch from '#components/TabSearch';
import { useKeyMode } from '#hooks/use-key-mode';

import '../../assets/tailwind.css';

const Popup = () => {
  const { mode, setMode, helpOpen, setHelpOpen, toggleKeybindings } = useKeyMode();

  return (
    <div
      // A click anywhere else must not stop the typing.
      onClick={(event) => event.currentTarget.querySelector('input')?.focus()}
      className="w-[600px] bg-background"
    >
      <TabSearch
        className="h-[420px]"
        isPopup
        mode={mode}
        onModeChange={setMode}
        helpOpen={helpOpen}
        onHelpChange={setHelpOpen}
        onClose={() => window.close()}
      />
      <StatusLine
        className="border-t px-3 py-1.5"
        mode={mode}
        isPopup
        helpOpen={helpOpen}
        onHelpChange={setHelpOpen}
        onToggleKeybindings={toggleKeybindings}
      />
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(<Popup />);
