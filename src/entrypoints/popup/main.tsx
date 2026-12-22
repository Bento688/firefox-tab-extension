import ReactDOM from 'react-dom/client';

import StatusLine from '#components/StatusLine';
import TabSearch from '#components/TabSearch';
import { useKeyMode } from '#hooks/use-key-mode';
import { usePageTheme } from '#hooks/use-page-theme';
import { useSetting } from '#hooks/use-setting';
import { DEFAULT_FONT_SIZE, fontSizeSetting, minimalSetting } from '#lib/settings';

import '../../assets/tailwind.css';

const Popup = () => {
  const { mode, setMode, helpOpen, setHelpOpen, toggleKeybindings } = useKeyMode();
  const [fontSize] = useSetting(fontSizeSetting);
  const [minimal] = useSetting(minimalSetting);
  usePageTheme();

  return (
    <div
      // A click anywhere else must not stop the typing.
      onClick={(event) => event.currentTarget.querySelector('input')?.focus()}
      style={{ fontSize: fontSize ?? DEFAULT_FONT_SIZE }}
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
        // Until the setting is loaded, so that the hints don't flash.
        minimal={minimal ?? true}
        helpOpen={helpOpen}
        onHelpChange={setHelpOpen}
        onToggleKeybindings={toggleKeybindings}
      />
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(<Popup />);
