import { type ReactNode, useEffect, useState } from 'react';

import { usePageTheme } from '#hooks/use-page-theme';
import { useSetting } from '#hooks/use-setting';
import {
  FONT_SIZES,
  fontSizeSetting,
  type Keybindings,
  keybindingsSetting,
  minimalSetting,
  overlaySizeSetting,
  SIZE_PRESETS,
  type Size,
  type Theme,
  THEMES,
} from '#lib/settings';

const Settings = () => (
  <main className="mx-auto flex max-w-[640px] flex-col gap-6 px-4 py-12 font-mono text-[13px] leading-5 text-foreground">
    <h1 className="text-[18px] font-bold text-primary">&gt; Tab Telescope settings</h1>
    <KeysSection />
    <ThemeSection />
    <SizeSection />
    <TextSizeSection />
    <BottomLineSection />
    <ShortcutSection />
    <p className="text-muted-foreground">Changes are saved right away.</p>
  </main>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="min-w-0 rounded-md border border-ring/60 px-4 pt-2 pb-4">
    <legend className="px-2 text-primary">{title}</legend>
    {children}
  </fieldset>
);

const Button = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    onClick={onClick}
    className="rounded-md border border-ring/60 px-3 py-1 text-primary outline-none hover:bg-muted focus-visible:ring-1 focus-visible:ring-ring"
  >
    {children}
  </button>
);

type ChoicesProps = {
  name: string;
  choices: { label: string; checked: boolean; onSelect: () => void }[];
};

/** A row of buttons, of which one can be selected. */
const Choices = ({ name, choices }: ChoicesProps) => (
  <div className="flex gap-2 px-2">
    {choices.map(({ label, checked, onSelect }) => (
      <label
        key={label}
        className="flex-1 cursor-pointer rounded-md border border-ring/60 py-1 text-center hover:bg-muted has-checked:border-primary has-checked:bg-muted has-checked:font-bold has-checked:text-primary has-focus-visible:ring-1 has-focus-visible:ring-ring"
      >
        <input
          type="radio"
          name={name}
          value={label}
          checked={checked}
          onChange={onSelect}
          className="sr-only"
        />
        {label}
      </label>
    ))}
  </div>
);

const KEY_OPTIONS: { value: Keybindings; label: string; description: string }[] = [
  {
    value: 'vim',
    label: 'Vim',
    description: 'Type to search, then press Escape or jk to move with j and k.',
  },
  {
    value: 'standard',
    label: 'Standard',
    description: 'Always type to search, and move with the arrow keys.',
  },
];

const KeysSection = () => {
  const [keybindings, setKeybindings] = useSetting(keybindingsSetting);

  return (
    <Section title="Keys">
      {KEY_OPTIONS.map(({ value, label, description }) => (
        <label key={value} className="flex items-baseline gap-3 rounded-md px-2 py-1.5 hover:bg-muted">
          <input
            type="radio"
            name="keybindings"
            value={value}
            checked={keybindings === value}
            onChange={() => setKeybindings(value)}
            className="translate-y-0.5 accent-primary"
          />
          <span>
            <span className="font-bold">{label}</span>
            <span className="block text-muted-foreground">{description}</span>
          </span>
        </label>
      ))}
    </Section>
  );
};

const ThemeSection = () => {
  const [theme, setTheme] = usePageTheme();
  if (!theme) return null;

  return (
    <Section title="Theme">
      <div className="grid grid-cols-2 gap-2 px-2 pt-2 sm:grid-cols-3">
        {(Object.keys(THEMES) as Theme[]).map((option) => (
          // Each choice has the colors of its own theme.
          <label
            key={option}
            data-theme={option}
            className="cursor-pointer rounded-md border-2 border-border bg-background px-3 py-2 text-foreground hover:border-ring has-checked:border-primary has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              name="theme"
              value={option}
              checked={theme === option}
              onChange={() => setTheme(option)}
              className="sr-only"
            />
            {THEMES[option]}
            <span aria-hidden className="block text-muted-foreground">
              <span className="font-bold text-primary">&gt;</span>{' '}
              <span className="font-bold text-match">tab</span>s
            </span>
          </label>
        ))}
      </div>
    </Section>
  );
};

const SizeSection = () => {
  const [size, setSize] = useSetting(overlaySizeSetting);
  if (!size) return null;

  return (
    <Section title="Size">
      <SizePreview size={size} />
      <Choices
        name="size"
        choices={Object.entries(SIZE_PRESETS).map(([label, preset]) => ({
          label,
          checked: size.width === preset.width && size.height === preset.height,
          onSelect: () => setSize(preset),
        }))}
      />
      <p className="mt-3 px-2 text-muted-foreground">
        {size.width} × {size.height} px, or less in a small window. For another size, drag the edges of
        the search.
      </p>
    </Section>
  );
};

/** The search on a small copy of the screen. */
const SizePreview = ({ size }: { size: Size }) => {
  const { availWidth, availHeight } = window.screen;

  return (
    <div
      aria-hidden
      style={{ aspectRatio: `${availWidth} / ${availHeight}` }}
      className="mx-auto my-3 flex w-[260px] items-center justify-center rounded-md border bg-card"
    >
      <div
        style={{
          width: `${(size.width / availWidth) * 100}%`,
          height: `${(size.height / availHeight) * 100}%`,
        }}
        className="max-h-4/5 max-w-4/5 rounded-sm border border-primary bg-background"
      />
    </div>
  );
};

const TextSizeSection = () => {
  const [fontSize, setFontSize] = useSetting(fontSizeSetting);
  if (!fontSize) return null;

  return (
    <Section title="Text size">
      <div
        aria-hidden
        style={{ fontSize }}
        className="mx-2 my-3 flex h-12 items-center justify-between gap-4 rounded-md border bg-card px-3 whitespace-nowrap"
      >
        <span>Tab Telescope</span>
        <span className="text-muted-foreground">example.com</span>
      </div>
      <Choices
        name="font-size"
        choices={FONT_SIZES.map((option) => ({
          label: `${option} px`,
          checked: fontSize === option,
          onSelect: () => setFontSize(option),
        }))}
      />
    </Section>
  );
};

const BottomLineSection = () => {
  const [minimal, setMinimal] = useSetting(minimalSetting);
  if (minimal === null) return null;

  return (
    <Section title="Bottom line">
      <div className="pt-2">
        <Choices
          name="bottom-line"
          choices={[
            { label: 'Key hints', checked: !minimal, onSelect: () => setMinimal(false) },
            { label: 'Minimal', checked: minimal, onSelect: () => setMinimal(true) },
          ]}
        />
      </div>
      <p className="mt-3 px-2 text-muted-foreground">
        Minimal shows only the mode, and g? for the list of all keys.
      </p>
    </Section>
  );
};

const ShortcutSection = () => {
  const [shortcut, setShortcut] = useState<string>();

  useEffect(() => {
    async function loadShortcut() {
      const commands = await browser.commands.getAll();
      setShortcut(commands.find(({ name }) => name === 'toggle-tab-search')?.shortcut);
    }

    loadShortcut();
    // It is changed on a page of Firefox, so look again when the user comes back.
    window.addEventListener('focus', loadShortcut);
    document.addEventListener('visibilitychange', loadShortcut);
    return () => {
      window.removeEventListener('focus', loadShortcut);
      document.removeEventListener('visibilitychange', loadShortcut);
    };
  }, []);

  return (
    <Section title="Shortcut">
      <div className="flex items-center justify-between gap-4 px-2 pt-1">
        <p>
          Open the search with{' '}
          <kbd className="font-mono font-bold text-match">{displayShortcut(shortcut)}</kbd>
        </p>
        <Button onClick={openShortcutSettings}>Change in Firefox</Button>
      </div>
    </Section>
  );
};

/** Firefox calls the Control key of a Mac "MacCtrl", and its Command key "Ctrl" or "Command". */
function displayShortcut(shortcut?: string) {
  if (!shortcut) return 'no shortcut';
  if (!navigator.platform.startsWith('Mac')) return shortcut;
  return shortcut
    .replace(/\bCtrl\b/, 'Command')
    .replace('MacCtrl', 'Control')
    .replace('Alt', 'Option');
}

function openShortcutSettings() {
  // Only Firefox has this function, so the shared browser types leave it out.
  const commands = browser.commands as unknown as { openShortcutSettings: () => Promise<void> };
  return commands.openShortcutSettings();
}

export default Settings;
